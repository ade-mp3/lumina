using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Effects;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using Microsoft.Win32;

namespace LuminaInstaller
{
    // Read-only bounded stream to read appended ZIP payload straight from inside LUMINA-Setup.exe with ~0 RAM overhead!
    sealed class SubStream : Stream
    {
        private readonly Stream _base;
        private readonly long _offset;
        private readonly long _length;
        private long _pos;

        public SubStream(Stream baseStream, long offset, long length)
        {
            _base = baseStream;
            _offset = offset;
            _length = length;
            _base.Seek(_offset, SeekOrigin.Begin);
        }

        public override bool CanRead { get { return true; } }
        public override bool CanSeek { get { return true; } }
        public override bool CanWrite { get { return false; } }
        public override long Length { get { return _length; } }
        public override long Position
        {
            get { return _pos; }
            set { Seek(value, SeekOrigin.Begin); }
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            long rem = _length - _pos;
            if (rem <= 0) return 0;
            if (count > rem) count = (int)rem;
            _base.Seek(_offset + _pos, SeekOrigin.Begin);
            int read = _base.Read(buffer, offset, count);
            _pos += read;
            return read;
        }

        public override long Seek(long offset, SeekOrigin origin)
        {
            long target = origin == SeekOrigin.Begin ? offset
                : origin == SeekOrigin.Current ? _pos + offset
                : _length + offset;
            if (target < 0) target = 0;
            if (target > _length) target = _length;
            _pos = target;
            _base.Seek(_offset + _pos, SeekOrigin.Begin);
            return _pos;
        }

        public override void Flush() { }
        public override void SetLength(long value) { throw new NotSupportedException(); }
        public override void Write(byte[] buffer, int offset, int count) { throw new NotSupportedException(); }
    }

    static class InstallerCore
    {
        public const string APP_NAME = "LUMINA";
        public const string APP_VERSION = "2.4.1";
        private static readonly byte[] MAGIC = Encoding.ASCII.GetBytes("LUMINA_PAYLOAD_1"); // 16 bytes

        public static string InstallDir
        {
            get { return System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "LUMINA"); }
        }

        public static string AppDataDir
        {
            get { return System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "lumina"); }
        }

        public static string InstalledExe
        {
            get { return System.IO.Path.Combine(InstallDir, "LUMINA.exe"); }
        }

        public static bool FindAppendedPayload(string exePath, out long offset, out long length)
        {
            offset = 0;
            length = 0;
            try
            {
                using (var fs = new FileStream(exePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                {
                    if (fs.Length < 40) return false;
                    fs.Seek(-32, SeekOrigin.End);
                    byte[] footer = new byte[32];
                    if (fs.Read(footer, 0, 32) != 32) return false;
                    for (int i = 0; i < 16; i++)
                    {
                        if (footer[i] != MAGIC[i]) return false;
                    }
                    offset = BitConverter.ToInt64(footer, 16);
                    length = BitConverter.ToInt64(footer, 24);
                    return offset > 0 && length > 1024 && (offset + length + 32) <= fs.Length;
                }
            }
            catch
            {
                return false;
            }
        }

        public static void StopRunningLumina(bool waitForSelfExit = false)
        {
            if (waitForSelfExit)
            {
                System.Threading.Thread.Sleep(650);
            }
            try
            {
                var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:3847/api/shutdown");
                req.Method = "POST";
                req.Timeout = 400;
                using (req.GetResponse()) { }
            }
            catch { }

            // Retry until ALL Electron/Chromium & AudioLoopback processes have completely exited!
            for (int attempt = 0; attempt < 12; attempt++)
            {
                int alive = 0;
                foreach (var name in new[] { "LUMINA", "AudioLoopback" })
                {
                    try
                    {
                        var procs = Process.GetProcessesByName(name);
                        alive += procs.Length;
                        foreach (var p in procs)
                        {
                            try { p.Kill(); } catch { }
                        }
                    }
                    catch { }
                }
                if (alive == 0) break;
                System.Threading.Thread.Sleep(350);
            }
            System.Threading.Thread.Sleep(400);
        }

        public static void CreateShortcut(string shortcutPath, string targetExe, string workDir, string description)
        {
            try
            {
                Type t = Type.GetTypeFromProgID("WScript.Shell");
                dynamic shell = Activator.CreateInstance(t);
                dynamic sc = shell.CreateShortcut(shortcutPath);
                sc.TargetPath = targetExe;
                sc.WorkingDirectory = workDir;
                sc.IconLocation = targetExe + ",0";
                sc.Description = description;
                sc.Save();
            }
            catch { }
        }

        public static void WriteUninstallerAndRegistry(string installDir, long totalBytes)
        {
            string uninstCmd = System.IO.Path.Combine(installDir, "Uninstall-LUMINA.cmd");
            string desktopLnk = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "LUMINA.lnk");
            string startLnk = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "LUMINA.lnk");
            string stopCompanion = System.IO.Path.Combine(AppDataDir, ".companion-stop");

            string cmdContent =
                "@echo off\r\n" +
                "title Desinstalando LUMINA\r\n" +
                "taskkill /IM LUMINA.exe /F >nul 2>&1\r\n" +
                "taskkill /IM AudioLoopback.exe /F >nul 2>&1\r\n" +
                "echo 1 > \"" + stopCompanion + "\" 2>nul\r\n" +
                "reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\" /v \"LUMINA_SpotifyCompanion\" /f >nul 2>&1\r\n" +
                "reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\LUMINA\" /f >nul 2>&1\r\n" +
                "del /F /Q \"" + desktopLnk + "\" >nul 2>&1\r\n" +
                "del /F /Q \"" + startLnk + "\" >nul 2>&1\r\n" +
                "timeout /t 1 /nobreak >nul\r\n" +
                "start \"\" /min cmd /c \"timeout /t 2 /nobreak >nul & rmdir /S /Q \\\"" + installDir + "\\\"\"\r\n" +
                "exit\r\n";
            File.WriteAllText(uninstCmd, cmdContent, Encoding.UTF8);

            try
            {
                using (var key = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\LUMINA"))
                {
                    if (key != null)
                    {
                        key.SetValue("DisplayName", APP_NAME);
                        key.SetValue("DisplayVersion", APP_VERSION);
                        key.SetValue("Publisher", "LUMINA");
                        key.SetValue("InstallLocation", installDir);
                        key.SetValue("DisplayIcon", System.IO.Path.Combine(installDir, "LUMINA.exe") + ",0");
                        key.SetValue("UninstallString", "cmd.exe /c \"" + uninstCmd + "\"");
                        key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                        key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                        key.SetValue("EstimatedSize", (int)Math.Max(1024, totalBytes / 1024), RegistryValueKind.DWord);
                    }
                }
            }
            catch { }
        }

        public static void ApplySpotifySyncPrefs(bool syncWithSpotify)
        {
            try
            {
                Directory.CreateDirectory(AppDataDir);
                string cfgPath = System.IO.Path.Combine(AppDataDir, ".kroma-config.json");
                string cfg = File.Exists(cfgPath) ? File.ReadAllText(cfgPath, Encoding.UTF8) : "{}";
                if (!cfg.Contains("spotifyAutoLaunch"))
                {
                    cfg = cfg.Trim();
                    if (cfg == "{}" || cfg.Length < 2)
                        cfg = "{\"spotifyAutoLaunch\":" + (syncWithSpotify ? "true" : "false") + "}";
                    else if (cfg.EndsWith("}"))
                        cfg = cfg.Substring(0, cfg.Length - 1) + ",\"spotifyAutoLaunch\":" + (syncWithSpotify ? "true" : "false") + "}";
                    File.WriteAllText(cfgPath, cfg, Encoding.UTF8);
                }
            }
            catch { }
        }

        public static void PerformInstall(bool createDesktopShortcut, bool syncWithSpotify, Action<double, string> onProgress, bool isAutoUpdate = false)
        {
            string selfExe = Assembly.GetExecutingAssembly().Location;
            long offset, length;
            if (!FindAppendedPayload(selfExe, out offset, out length))
                throw new Exception("No se encontró el paquete de instalación interno de LUMINA.");

            onProgress(4, isAutoUpdate ? "Cerrando versión anterior..." : "Preparando instalación...");
            StopRunningLumina(isAutoUpdate);

            string targetDir = InstallDir;
            Directory.CreateDirectory(targetDir);

            onProgress(10, "Extrayendo motor visual y audio WASAPI...");
            long totalExtractedBytes = 0;

            using (var fs = new FileStream(selfExe, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
            using (var sub = new SubStream(fs, offset, length))
            using (var zip = new ZipArchive(sub, ZipArchiveMode.Read))
            {
                int total = Math.Max(1, zip.Entries.Count);
                int done = 0;
                foreach (var entry in zip.Entries)
                {
                    string rel = entry.FullName.Replace('/', '\\');
                    string destPath = System.IO.Path.Combine(targetDir, rel);
                    if (string.IsNullOrEmpty(entry.Name) || rel.EndsWith("\\"))
                    {
                        Directory.CreateDirectory(destPath);
                    }
                    else
                    {
                        string dir = System.IO.Path.GetDirectoryName(destPath);
                        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
                        // Bulletproof per-file retry loop handles transient Windows/Chromium/Defender file locks!
                        Exception lastEx = null;
                        bool extracted = false;
                        for (int r = 0; r < 10; r++)
                        {
                            try
                            {
                                entry.ExtractToFile(destPath, true);
                                extracted = true;
                                break;
                            }
                            catch (IOException ex)
                            {
                                lastEx = ex;
                                foreach (var pn in new[] { "LUMINA", "AudioLoopback" })
                                {
                                    try { foreach (var p in Process.GetProcessesByName(pn)) { try { p.Kill(); } catch { } } } catch { }
                                }
                                System.Threading.Thread.Sleep(350);
                            }
                            catch (UnauthorizedAccessException ex)
                            {
                                lastEx = ex;
                                System.Threading.Thread.Sleep(350);
                            }
                        }
                        if (!extracted && lastEx != null) throw lastEx;
                        totalExtractedBytes += entry.Length;
                    }
                    done++;
                    if (done % 4 == 0 || done == total)
                    {
                        double pct = 10.0 + (done / (double)total) * 80.0;
                        string stage = pct < 40 ? "Instalando motor gráfico WebGL y shaders..."
                            : pct < 72 ? "Configurando audio en tiempo real y letras..."
                            : "Finalizando archivos de LUMINA...";
                        onProgress(pct, stage);
                    }
                }
            }

            onProgress(93, "Creando accesos directos...");
            string exePath = InstalledExe;
            try { File.SetLastWriteTimeUtc(exePath, DateTime.UtcNow); } catch { }
            string startLnk = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "LUMINA.lnk");
            CreateShortcut(startLnk, exePath, targetDir, "LUMINA — Atmósfera musical viva");
            if (createDesktopShortcut)
            {
                string deskLnk = System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "LUMINA.lnk");
                CreateShortcut(deskLnk, exePath, targetDir, "LUMINA — Atmósfera musical viva");
            }

            onProgress(97, "Registrando aplicación y sincronización con Spotify...");
            WriteUninstallerAndRegistry(targetDir, totalExtractedBytes);
            ApplySpotifySyncPrefs(syncWithSpotify);
            onProgress(100, "¡LUMINA instalado correctamente!");
        }

        public static void LaunchLumina()
        {
            try
            {
                var psi = new ProcessStartInfo(InstalledExe)
                {
                    WorkingDirectory = InstallDir,
                    UseShellExecute = false
                };
                if (psi.EnvironmentVariables.ContainsKey("ELECTRON_RUN_AS_NODE"))
                    psi.EnvironmentVariables.Remove("ELECTRON_RUN_AS_NODE");
                Process.Start(psi);
            }
            catch
            {
                try { Process.Start(InstalledExe); } catch { }
            }
        }
    }

    public class InstallerWindow : Window
    {
        private CheckBox _chkDesktop;
        private CheckBox _chkSpotify;
        private StackPanel _welcomePanel;
        private StackPanel _progressPanel;
        private StackPanel _donePanel;
        private Border _progressFill;
        private Border _progressTrack;
        private TextBlock _statusText;
        private TextBlock _pctText;
        private bool _installing;
        private readonly bool _autoUpdate;

        public InstallerWindow(bool autoUpdate = false)
        {
            _autoUpdate = autoUpdate;
            Title = autoUpdate ? "Actualizando LUMINA" : "Instalar LUMINA";
            Width = 500;
            Height = 420;
            WindowStyle = WindowStyle.None;
            AllowsTransparency = true;
            Background = Brushes.Transparent;
            ResizeMode = ResizeMode.NoResize;
            WindowStartupLocation = WindowStartupLocation.CenterScreen;
            FontFamily = new FontFamily("Segoe UI");

            BuildUI();
            if (_autoUpdate)
            {
                Loaded += (s, e) => StartInstall();
            }
        }

        private BitmapImage LoadEmbeddedIcon()
        {
            try
            {
                using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("icon.png"))
                {
                    if (s == null) return null;
                    var img = new BitmapImage();
                    img.BeginInit();
                    img.CacheOption = BitmapCacheOption.OnLoad;
                    img.StreamSource = s;
                    img.EndInit();
                    img.Freeze();
                    return img;
                }
            }
            catch { return null; }
        }

        private Color Hex(string hex, byte a = 255)
        {
            var c = (Color)ColorConverter.ConvertFromString(hex);
            return Color.FromArgb(a, c.R, c.G, c.B);
        }

        private Button MakeChromeBtn(string glyph, Action onClick, bool isClose = false)
        {
            var btn = new Button
            {
                Content = glyph,
                Width = 30,
                Height = 30,
                Margin = new Thickness(4, 0, 0, 0),
                Foreground = new SolidColorBrush(Color.FromArgb(190, 255, 255, 255)),
                Background = new SolidColorBrush(Color.FromArgb(20, 255, 255, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(30, 255, 255, 255)),
                BorderThickness = new Thickness(1),
                FontSize = 12,
                Cursor = Cursors.Hand
            };
            var tpl = new ControlTemplate(typeof(Button));
            var bd = new FrameworkElementFactory(typeof(Border));
            bd.Name = "bd";
            bd.SetValue(Border.CornerRadiusProperty, new CornerRadius(15));
            bd.SetBinding(Border.BackgroundProperty, new System.Windows.Data.Binding("Background") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            bd.SetBinding(Border.BorderBrushProperty, new System.Windows.Data.Binding("BorderBrush") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            bd.SetBinding(Border.BorderThicknessProperty, new System.Windows.Data.Binding("BorderThickness") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            var cp = new FrameworkElementFactory(typeof(ContentPresenter));
            cp.SetValue(ContentPresenter.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            cp.SetValue(ContentPresenter.VerticalAlignmentProperty, VerticalAlignment.Center);
            bd.AppendChild(cp);
            tpl.VisualTree = bd;
            var trig = new Trigger { Property = UIElement.IsMouseOverProperty, Value = true };
            trig.Setters.Add(new Setter(Border.BackgroundProperty, new SolidColorBrush(isClose ? Color.FromArgb(185, 239, 68, 68) : Color.FromArgb(48, 255, 255, 255)), "bd"));
            tpl.Triggers.Add(trig);
            btn.Template = tpl;
            btn.Click += (s, e) => onClick();
            return btn;
        }

        private Button MakePrimaryButton(string text, Action onClick)
        {
            var grad = new LinearGradientBrush
            {
                StartPoint = new Point(0, 0),
                EndPoint = new Point(1, 1)
            };
            grad.GradientStops.Add(new GradientStop(Hex("#7C3AED"), 0.0));
            grad.GradientStops.Add(new GradientStop(Hex("#3B82F6"), 0.55));
            grad.GradientStops.Add(new GradientStop(Hex("#06B6D4"), 1.0));

            var btn = new Button
            {
                Content = text,
                Height = 44,
                MinWidth = 240,
                Foreground = Brushes.White,
                FontSize = 14.5,
                FontWeight = FontWeights.SemiBold,
                Background = grad,
                Cursor = Cursors.Hand,
                Effect = new DropShadowEffect
                {
                    Color = Hex("#6366F1"),
                    BlurRadius = 24,
                    ShadowDepth = 0,
                    Opacity = 0.55
                }
            };
            var tpl = new ControlTemplate(typeof(Button));
            var bd = new FrameworkElementFactory(typeof(Border));
            bd.Name = "bd";
            bd.SetValue(Border.CornerRadiusProperty, new CornerRadius(14));
            bd.SetValue(Border.BorderBrushProperty, new SolidColorBrush(Color.FromArgb(75, 255, 255, 255)));
            bd.SetValue(Border.BorderThicknessProperty, new Thickness(1));
            bd.SetBinding(Border.BackgroundProperty, new System.Windows.Data.Binding("Background") { RelativeSource = new System.Windows.Data.RelativeSource(System.Windows.Data.RelativeSourceMode.TemplatedParent) });
            var cp = new FrameworkElementFactory(typeof(ContentPresenter));
            cp.SetValue(ContentPresenter.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            cp.SetValue(ContentPresenter.VerticalAlignmentProperty, VerticalAlignment.Center);
            bd.AppendChild(cp);
            tpl.VisualTree = bd;
            var trig = new Trigger { Property = UIElement.IsMouseOverProperty, Value = true };
            trig.Setters.Add(new Setter(UIElement.OpacityProperty, 0.92, "bd"));
            tpl.Triggers.Add(trig);
            btn.Template = tpl;
            btn.Click += (s, e) => onClick();
            return btn;
        }

        private CheckBox MakeGlassCheck(string label, bool isChecked)
        {
            return new CheckBox
            {
                Content = label,
                IsChecked = isChecked,
                Foreground = new SolidColorBrush(Color.FromArgb(220, 232, 238, 255)),
                FontSize = 12.8,
                Margin = new Thickness(0, 4, 0, 4),
                Cursor = Cursors.Hand
            };
        }

        private void BuildUI()
        {
            var outerWrap = new Grid { Margin = new Thickness(18) };

            // Obsidian Liquid Glass Card
            var cardBg = new LinearGradientBrush
            {
                StartPoint = new Point(0, 0),
                EndPoint = new Point(1, 1)
            };
            cardBg.GradientStops.Add(new GradientStop(Hex("#0C1020", 246), 0.0));
            cardBg.GradientStops.Add(new GradientStop(Hex("#070912", 250), 0.65));
            cardBg.GradientStops.Add(new GradientStop(Hex("#0A0F1E", 248), 1.0));

            var rimBrush = new LinearGradientBrush
            {
                StartPoint = new Point(0, 0),
                EndPoint = new Point(1, 1)
            };
            rimBrush.GradientStops.Add(new GradientStop(Color.FromArgb(85, 255, 255, 255), 0.0));
            rimBrush.GradientStops.Add(new GradientStop(Color.FromArgb(28, 160, 190, 255), 0.5));
            rimBrush.GradientStops.Add(new GradientStop(Color.FromArgb(45, 56, 189, 248), 1.0));

            var card = new Border
            {
                CornerRadius = new CornerRadius(24),
                Background = cardBg,
                BorderBrush = rimBrush,
                BorderThickness = new Thickness(1.2),
                ClipToBounds = true,
                Effect = new DropShadowEffect
                {
                    Color = Colors.Black,
                    BlurRadius = 26,
                    ShadowDepth = 6,
                    Opacity = 0.72
                }
            };

            var inner = new Grid();
            inner.MouseLeftButtonDown += (s, e) =>
            {
                if (e.ButtonState == MouseButtonState.Pressed) DragMove();
            };

            // Ambient Prismatic Glass Auras behind icon
            var auraCanvas = new Canvas { IsHitTestVisible = false };
            var aura1 = new Ellipse
            {
                Width = 280,
                Height = 200,
                Fill = new RadialGradientBrush(Color.FromArgb(72, 139, 92, 246), Color.FromArgb(0, 139, 92, 246))
            };
            Canvas.SetLeft(aura1, 30);
            Canvas.SetTop(aura1, -40);
            var aura2 = new Ellipse
            {
                Width = 240,
                Height = 190,
                Fill = new RadialGradientBrush(Color.FromArgb(56, 6, 182, 212), Color.FromArgb(0, 6, 182, 212))
            };
            Canvas.SetLeft(aura2, 200);
            Canvas.SetTop(aura2, -10);
            var aura3 = new Ellipse
            {
                Width = 220,
                Height = 160,
                Fill = new RadialGradientBrush(Color.FromArgb(42, 244, 114, 182), Color.FromArgb(0, 244, 114, 182))
            };
            Canvas.SetLeft(aura3, 120);
            Canvas.SetTop(aura3, 18);
            auraCanvas.Children.Add(aura1);
            auraCanvas.Children.Add(aura2);
            auraCanvas.Children.Add(aura3);
            inner.Children.Add(auraCanvas);

            // Top Window Controls
            var topBar = new StackPanel
            {
                Orientation = Orientation.Horizontal,
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(0, 14, 14, 0)
            };
            topBar.Children.Add(MakeChromeBtn("—", () => WindowState = WindowState.Minimized));
            topBar.Children.Add(MakeChromeBtn("✕", () => { if (!_installing) Close(); }, true));
            inner.Children.Add(topBar);

            // Main Content Column
            var mainStack = new StackPanel
            {
                VerticalAlignment = VerticalAlignment.Center,
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(34, 24, 34, 22),
                Width = 396
            };

            // Glowing LUMINA Liquid Glass Icon
            var iconImg = LoadEmbeddedIcon();
            if (iconImg != null)
            {
                var imgEl = new Image
                {
                    Source = iconImg,
                    Width = 84,
                    Height = 84,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    Margin = new Thickness(0, 0, 0, 14),
                    Effect = new DropShadowEffect
                    {
                        Color = Hex("#8B5CF6"),
                        BlurRadius = 26,
                        ShadowDepth = 0,
                        Opacity = 0.55
                    }
                };
                RenderOptions.SetBitmapScalingMode(imgEl, BitmapScalingMode.HighQuality);
                mainStack.Children.Add(imgEl);
            }

            mainStack.Children.Add(new TextBlock
            {
                Text = "L U M I N A",
                FontSize = 24,
                FontWeight = FontWeights.Bold,
                Foreground = Brushes.White,
                HorizontalAlignment = HorizontalAlignment.Center
            });

            mainStack.Children.Add(new TextBlock
            {
                Text = "Atmósfera musical viva  ·  v" + InstallerCore.APP_VERSION,
                FontSize = 12.5,
                Foreground = new SolidColorBrush(Color.FromArgb(175, 198, 212, 242)),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 4, 0, 20)
            });

            // --- PANEL 1: WELCOME ---
            _welcomePanel = new StackPanel { HorizontalAlignment = HorizontalAlignment.Stretch };
            var optCard = new Border
            {
                CornerRadius = new CornerRadius(14),
                Background = new SolidColorBrush(Color.FromArgb(14, 255, 255, 255)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(26, 255, 255, 255)),
                BorderThickness = new Thickness(1),
                Padding = new Thickness(16, 12, 16, 12),
                Margin = new Thickness(0, 0, 0, 18)
            };
            var optStack = new StackPanel();
            _chkDesktop = MakeGlassCheck("Crear acceso directo en el Escritorio", true);
            _chkSpotify = MakeGlassCheck("Abrir y cerrar automáticamente junto con Spotify", true);
            optStack.Children.Add(_chkDesktop);
            optStack.Children.Add(_chkSpotify);
            optCard.Child = optStack;
            _welcomePanel.Children.Add(optCard);

            var btnInstall = MakePrimaryButton("Instalar LUMINA", StartInstall);
            btnInstall.HorizontalAlignment = HorizontalAlignment.Center;
            _welcomePanel.Children.Add(btnInstall);

            _welcomePanel.Children.Add(new TextBlock
            {
                Text = "Instalación rápida en tu usuario (sin permisos de administrador)",
                FontSize = 10.8,
                Foreground = new SolidColorBrush(Color.FromArgb(115, 210, 220, 245)),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 10, 0, 0)
            });
            mainStack.Children.Add(_welcomePanel);

            // --- PANEL 2: INSTALLING ---
            _progressPanel = new StackPanel { Visibility = Visibility.Collapsed, Margin = new Thickness(0, 14, 0, 0) };
            var statusRow = new Grid { Margin = new Thickness(0, 0, 0, 10) };
            _statusText = new TextBlock
            {
                Text = "Preparando...",
                FontSize = 12.5,
                Foreground = new SolidColorBrush(Color.FromArgb(215, 226, 234, 255)),
                HorizontalAlignment = HorizontalAlignment.Left
            };
            _pctText = new TextBlock
            {
                Text = "0%",
                FontSize = 12.5,
                FontWeight = FontWeights.SemiBold,
                Foreground = Brushes.White,
                HorizontalAlignment = HorizontalAlignment.Right
            };
            statusRow.Children.Add(_statusText);
            statusRow.Children.Add(_pctText);
            _progressPanel.Children.Add(statusRow);

            _progressTrack = new Border
            {
                Height = 10,
                CornerRadius = new CornerRadius(5),
                Background = new SolidColorBrush(Color.FromArgb(26, 255, 255, 255)),
                ClipToBounds = true
            };
            var pGrad = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(1, 0) };
            pGrad.GradientStops.Add(new GradientStop(Hex("#F472B6"), 0.0));
            pGrad.GradientStops.Add(new GradientStop(Hex("#8B5CF6"), 0.5));
            pGrad.GradientStops.Add(new GradientStop(Hex("#22D3EE"), 1.0));
            _progressFill = new Border
            {
                Height = 10,
                Width = 12,
                CornerRadius = new CornerRadius(5),
                HorizontalAlignment = HorizontalAlignment.Left,
                Background = pGrad
            };
            _progressTrack.Child = _progressFill;
            _progressPanel.Children.Add(_progressTrack);
            mainStack.Children.Add(_progressPanel);

            // --- PANEL 3: DONE ---
            _donePanel = new StackPanel { Visibility = Visibility.Collapsed, HorizontalAlignment = HorizontalAlignment.Center };
            var okBadge = new Border
            {
                CornerRadius = new CornerRadius(999),
                Background = new SolidColorBrush(Color.FromArgb(38, 34, 197, 94)),
                BorderBrush = new SolidColorBrush(Color.FromArgb(120, 74, 222, 128)),
                BorderThickness = new Thickness(1),
                Padding = new Thickness(16, 6, 16, 6),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 4, 0, 18),
                Child = new TextBlock
                {
                    Text = "✓  Instalación completada",
                    FontSize = 13,
                    FontWeight = FontWeights.SemiBold,
                    Foreground = new SolidColorBrush(Hex("#DCFCE7"))
                }
            };
            _donePanel.Children.Add(okBadge);

            var btnLaunch = MakePrimaryButton("Abrir LUMINA", () =>
            {
                InstallerCore.LaunchLumina();
                Close();
            });
            _donePanel.Children.Add(btnLaunch);
            mainStack.Children.Add(_donePanel);

            inner.Children.Add(mainStack);
            card.Child = inner;
            outerWrap.Children.Add(card);
            Content = outerWrap;

            // Subtle smooth entrance fade
            Opacity = 0;
            Loaded += (s, e) =>
            {
                BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(220)));
            };
        }

        private async void StartInstall()
        {
            if (_installing) return;
            _installing = true;
            bool desk = _chkDesktop.IsChecked == true;
            bool spot = _chkSpotify.IsChecked == true;

            _welcomePanel.Visibility = Visibility.Collapsed;
            _progressPanel.Visibility = Visibility.Visible;

            try
            {
                await Task.Run(() =>
                {
                    InstallerCore.PerformInstall(desk, spot, (pct, msg) =>
                    {
                        Dispatcher.BeginInvoke(new Action(() =>
                        {
                            double clamped = Math.Max(0, Math.Min(100, pct));
                            _statusText.Text = msg;
                            _pctText.Text = ((int)Math.Round(clamped)) + "%";
                            double maxW = _progressTrack.ActualWidth > 0 ? _progressTrack.ActualWidth : 396;
                            _progressFill.Width = Math.Max(10, maxW * (clamped / 100.0));
                        }));
                    }, _autoUpdate);
                });

                _installing = false;
                if (_autoUpdate)
                {
                    InstallerCore.LaunchLumina();
                    Close();
                    return;
                }
                _progressPanel.Visibility = Visibility.Collapsed;
                _donePanel.Visibility = Visibility.Visible;
            }
            catch (Exception ex)
            {
                _installing = false;
                try
                {
                    Directory.CreateDirectory(InstallerCore.AppDataDir);
                    File.WriteAllText(System.IO.Path.Combine(InstallerCore.AppDataDir, "updater.log"), DateTime.Now + " | " + ex.ToString());
                }
                catch { }
                MessageBox.Show("No se pudo completar la instalación:\n" + ex.Message, "LUMINA", MessageBoxButton.OK, MessageBoxImage.Error);
                _progressPanel.Visibility = Visibility.Collapsed;
                _welcomePanel.Visibility = Visibility.Visible;
            }
        }
    }

    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            bool silent = false;
            bool autoUpdate = false;
            if (args != null)
            {
                foreach (var a in args)
                {
                    if (a.Equals("/S", StringComparison.OrdinalIgnoreCase) || a.Equals("--silent", StringComparison.OrdinalIgnoreCase))
                        silent = true;
                    else if (a.Equals("--update", StringComparison.OrdinalIgnoreCase))
                        autoUpdate = true;
                }
            }

            if (silent && !autoUpdate)
            {
                // Show sleek Negro Cristal live update progress card & auto-relaunch LUMINA!
                var appUpd = new Application();
                appUpd.Run(new InstallerWindow(true));
                return;
            }

            var app = new Application();
            app.Run(new InstallerWindow(autoUpdate));
        }
    }
}
