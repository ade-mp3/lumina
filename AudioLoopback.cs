using System;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace AudioLoopback
{
    enum EDataFlow { eRender = 0, eCapture = 1, eAll = 2 }
    enum ERole { eConsole = 0, eMultimedia = 1, eCommunications = 2 }

    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    class MMDeviceEnumeratorComObject { }

    [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceEnumerator
    {
        int NotImpl1();
        [PreserveSig]
        int GetDefaultAudioEndpoint(EDataFlow dataFlow, ERole role, out IMMDevice ppDevice);
    }

    [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDevice
    {
        [PreserveSig]
        int Activate(ref Guid iid, uint dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
        [PreserveSig]
        int OpenPropertyStore(uint stgmAccess, out IntPtr ppProperties);
        [PreserveSig]
        int GetId([MarshalAs(UnmanagedType.LPWStr)] out string ppstrId);
    }

    [Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioClient
    {
        [PreserveSig]
        int Initialize(int ShareMode, uint StreamFlags, long hnsBufferDuration, long hnsPeriodicity, IntPtr pFormat, IntPtr AudioSessionGuid);
        [PreserveSig]
        int GetBufferSize(out uint pNumBufferFrames);
        [PreserveSig]
        int GetStreamLatency(out long phnsLatency);
        [PreserveSig]
        int GetCurrentPadding(out uint pNumPaddingFrames);
        [PreserveSig]
        int IsFormatSupported(int ShareMode, IntPtr pFormat, out IntPtr ppClosestMatch);
        [PreserveSig]
        int GetMixFormat(out IntPtr ppDeviceFormat);
        [PreserveSig]
        int GetDevicePeriod(out long phnsDefaultDevicePeriod, out long phnsMinimumDevicePeriod);
        [PreserveSig]
        int Start();
        [PreserveSig]
        int Stop();
        [PreserveSig]
        int Reset();
        [PreserveSig]
        int SetEventHandle(IntPtr eventHandle);
        [PreserveSig]
        int GetService(ref Guid riid, [MarshalAs(UnmanagedType.IUnknown)] out object ppv);
    }

    [Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioCaptureClient
    {
        [PreserveSig]
        int GetBuffer(out IntPtr ppData, out uint pNumFramesToRead, out uint pdwFlags, out ulong pu64DevicePosition, out ulong pu64QPCPosition);
        [PreserveSig]
        int ReleaseBuffer(uint NumFramesRead);
        [PreserveSig]
        int GetNextPacketSize(out uint pNumFramesInNextPacket);
    }

    [StructLayout(LayoutKind.Sequential)]
    struct WAVEFORMATEX
    {
        public ushort wFormatTag;
        public ushort nChannels;
        public uint nSamplesPerSec;
        public uint nAvgBytesPerSec;
        public ushort nBlockAlign;
        public ushort wBitsPerSample;
        public ushort cbSize;
    }

    class Program
    {
        const int FFT_SIZE = 1024;
        const int NUM_BANDS = 48;
        const uint AUDCLNT_STREAMFLAGS_LOOPBACK = 0x00020000;
        const uint AUDCLNT_BUFFERFLAGS_SILENT = 0x2;

        static float[] ringBuffer = new float[FFT_SIZE];
        static int ringPos = 0;
        static double[] hannWindow = new double[FFT_SIZE];
        static double[] fftReal = new double[FFT_SIZE];
        static double[] fftImag = new double[FFT_SIZE];
        static double[] smoothBands = new double[NUM_BANDS];
        static int[] bandStart = new int[NUM_BANDS];
        static int[] bandEnd = new int[NUM_BANDS];

        static double bassAvg = 0.05;
        static double lastBeatVal = 0.0;
        static long lastBeatTime = 0;
        static int parentPid = 0;
        static float[] tmpFloat = new float[4096];
        static short[] tmpShort = new short[4096];

        static bool IsParentAlive()
        {
            if (parentPid <= 0) return true;
            try
            {
                using (var p = System.Diagnostics.Process.GetProcessById(parentPid))
                {
                    return !p.HasExited;
                }
            }
            catch
            {
                return false;
            }
        }

        static void Main(string[] args)
        {
            Console.OutputEncoding = Encoding.UTF8;
            if (args != null && args.Length > 0) int.TryParse(args[0], out parentPid);
            for (int i = 0; i < FFT_SIZE; i++)
                hannWindow[i] = 0.5 * (1.0 - Math.Cos(2.0 * Math.PI * i / (FFT_SIZE - 1)));

            while (IsParentAlive())
            {
                try
                {
                    RunLoopback();
                }
                catch (Exception ex)
                {
                    Console.Error.WriteLine("AudioLoopback error: " + ex.Message);
                }
                if (!IsParentAlive()) break;
                Thread.Sleep(1200);
            }
        }

        static void InitBands(uint sampleRate)
        {
            double minFreq = 28.0;
            double maxFreq = Math.Min(15000.0, sampleRate * 0.45);
            double binHz = (double)sampleRate / FFT_SIZE;

            for (int i = 0; i < NUM_BANDS; i++)
            {
                double f0 = minFreq * Math.Pow(maxFreq / minFreq, (double)i / NUM_BANDS);
                double f1 = minFreq * Math.Pow(maxFreq / minFreq, (double)(i + 1) / NUM_BANDS);
                int b0 = Math.Max(1, (int)Math.Floor(f0 / binHz));
                int b1 = Math.Max(b0, Math.Min(FFT_SIZE / 2 - 1, (int)Math.Ceiling(f1 / binHz)));
                bandStart[i] = b0;
                bandEnd[i] = b1;
            }
        }

        static void RunLoopback()
        {
            IMMDeviceEnumerator enumerator = null;
            IMMDevice device = null;
            IAudioClient audioClient = null;
            IAudioCaptureClient captureClient = null;

            try
            {
                enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
                int hr = enumerator.GetDefaultAudioEndpoint(EDataFlow.eRender, ERole.eMultimedia, out device);
                if (hr != 0 || device == null)
                    throw new Exception("No default audio render endpoint found (hr=" + hr + ")");

                string activeDeviceId = "";
                device.GetId(out activeDeviceId);

                Guid iidAudioClient = new Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2");
                object audioClientObj;
                hr = device.Activate(ref iidAudioClient, 0x17, IntPtr.Zero, out audioClientObj);
                if (hr != 0) throw new Exception("Activate IAudioClient failed (hr=" + hr + ")");
                audioClient = (IAudioClient)audioClientObj;

                IntPtr pFormat;
                hr = audioClient.GetMixFormat(out pFormat);
                if (hr != 0) throw new Exception("GetMixFormat failed (hr=" + hr + ")");

                var fmt = (WAVEFORMATEX)Marshal.PtrToStructure(pFormat, typeof(WAVEFORMATEX));
                InitBands(fmt.nSamplesPerSec);

                // 100ms buffer in 100-ns units
                hr = audioClient.Initialize(0, AUDCLNT_STREAMFLAGS_LOOPBACK, 1000000, 0, pFormat, IntPtr.Zero);
                Marshal.FreeCoTaskMem(pFormat);
                if (hr != 0) throw new Exception("IAudioClient.Initialize failed (hr=" + hr + ")");

                Guid iidCapture = new Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317");
                object captureObj;
                hr = audioClient.GetService(ref iidCapture, out captureObj);
                if (hr != 0) throw new Exception("GetService IAudioCaptureClient failed (hr=" + hr + ")");
                captureClient = (IAudioCaptureClient)captureObj;

                hr = audioClient.Start();
                if (hr != 0) throw new Exception("IAudioClient.Start failed (hr=" + hr + ")");

                var sw = System.Diagnostics.Stopwatch.StartNew();
                long nextEmitMs = 0;
                long nextDeviceCheckMs = 2500;
                bool isFloat = (fmt.wBitsPerSample == 32);
                int channels = Math.Max(1, (int)fmt.nChannels);
                var sb = new StringBuilder(1024);

                while (true)
                {
                    uint packetLength = 0;
                    hr = captureClient.GetNextPacketSize(out packetLength);
                    if (hr != 0) break;

                    bool gotAudio = false;
                    while (packetLength > 0)
                    {
                        IntPtr pData;
                        uint numFrames;
                        uint flags;
                        ulong devPos, qpcPos;

                        hr = captureClient.GetBuffer(out pData, out numFrames, out flags, out devPos, out qpcPos);
                        if (hr != 0) break;

                        bool silent = (flags & AUDCLNT_BUFFERFLAGS_SILENT) != 0;
                        if (silent)
                        {
                            for (uint f = 0; f < numFrames; f++)
                            {
                                ringBuffer[ringPos] = 0f;
                                ringPos = (ringPos + 1) & (FFT_SIZE - 1);
                            }
                        }
                        else if (isFloat)
                        {
                            int totalFloats = (int)numFrames * channels;
                            if (tmpFloat.Length < totalFloats) tmpFloat = new float[totalFloats * 2];
                            Marshal.Copy(pData, tmpFloat, 0, totalFloats);
                            for (int f = 0; f < numFrames; f++)
                            {
                                float sum = 0f;
                                int idx = f * channels;
                                for (int c = 0; c < channels; c++) sum += tmpFloat[idx + c];
                                ringBuffer[ringPos] = sum / channels;
                                ringPos = (ringPos + 1) & (FFT_SIZE - 1);
                            }
                        }
                        else
                        {
                            int totalShorts = (int)numFrames * channels;
                            if (tmpShort.Length < totalShorts) tmpShort = new short[totalShorts * 2];
                            Marshal.Copy(pData, tmpShort, 0, totalShorts);
                            for (int f = 0; f < numFrames; f++)
                            {
                                float sum = 0f;
                                int idx = f * channels;
                                for (int c = 0; c < channels; c++) sum += tmpShort[idx + c] / 32768f;
                                ringBuffer[ringPos] = sum / channels;
                                ringPos = (ringPos + 1) & (FFT_SIZE - 1);
                            }
                        }

                        captureClient.ReleaseBuffer(numFrames);
                        gotAudio = true;
                        hr = captureClient.GetNextPacketSize(out packetLength);
                        if (hr != 0) break;
                    }

                    // If Windows didn't deliver packets (complete silence), gently decay buffer
                    if (!gotAudio)
                    {
                        for (int i = 0; i < 128; i++)
                        {
                            ringBuffer[ringPos] *= 0.85f;
                            ringPos = (ringPos + 1) & (FFT_SIZE - 1);
                        }
                    }

                    long now = sw.ElapsedMilliseconds;
                    if (now >= nextEmitMs)
                    {
                        nextEmitMs = now + 18; // ~55 FPS
                        ComputeAndEmit(sb, now);
                    }

                    // Hot-detect default audio device switches (e.g. plugging in Bluetooth headphones) & parent exit!
                    if (now >= nextDeviceCheckMs)
                    {
                        nextDeviceCheckMs = now + 2500;
                        if (!IsParentAlive()) break;
                        IMMDevice curDev;
                        if (enumerator.GetDefaultAudioEndpoint(EDataFlow.eRender, ERole.eMultimedia, out curDev) == 0 && curDev != null)
                        {
                            string curId = "";
                            curDev.GetId(out curId);
                            Marshal.ReleaseComObject(curDev);
                            if (!string.IsNullOrEmpty(curId) && curId != activeDeviceId)
                            {
                                break; // Reconnect cleanly to the newly selected output device!
                            }
                        }
                    }

                    Thread.Sleep(5);
                }

                audioClient.Stop();
            }
            finally
            {
                if (captureClient != null) Marshal.ReleaseComObject(captureClient);
                if (audioClient != null) Marshal.ReleaseComObject(audioClient);
                if (device != null) Marshal.ReleaseComObject(device);
                if (enumerator != null) Marshal.ReleaseComObject(enumerator);
            }
        }

        static void ComputeAndEmit(StringBuilder sb, long nowMs)
        {
            double rmsSum = 0;
            for (int i = 0; i < FFT_SIZE; i++)
            {
                double s = ringBuffer[(ringPos + i) & (FFT_SIZE - 1)];
                rmsSum += s * s;
                fftReal[i] = s * hannWindow[i];
                fftImag[i] = 0.0;
            }

            FFT(fftReal, fftImag);

            double bass = 0, lowMid = 0, mid = 0, high = 0;
            int cBass = 0, cLowMid = 0, cMid = 0, cHigh = 0;

            for (int b = 0; b < NUM_BANDS; b++)
            {
                double peak = 0;
                for (int k = bandStart[b]; k <= bandEnd[b]; k++)
                {
                    double mag = Math.Sqrt(fftReal[k] * fftReal[k] + fftImag[k] * fftImag[k]) / (FFT_SIZE * 0.25);
                    if (mag > peak) peak = mag;
                }

                // Perceptual weighting: boost highs slightly, log-compress dynamic range
                double weight = 0.85 + (double)b / NUM_BANDS * 1.45;
                double val = Math.Log10(1.0 + peak * weight * 18.0) / Math.Log10(19.0);
                if (val > 1.0) val = 1.0;
                if (val < 0.005) val = 0.0;

                // Fast attack, smooth decay
                if (val > smoothBands[b])
                    smoothBands[b] = smoothBands[b] * 0.25 + val * 0.75;
                else
                    smoothBands[b] = smoothBands[b] * 0.72 + val * 0.28;

                if (b < 8) { bass += smoothBands[b]; cBass++; }
                else if (b < 18) { lowMid += smoothBands[b]; cLowMid++; }
                else if (b < 34) { mid += smoothBands[b]; cMid++; }
                else { high += smoothBands[b]; cHigh++; }
            }

            bass /= Math.Max(1, cBass);
            lowMid /= Math.Max(1, cLowMid);
            mid /= Math.Max(1, cMid);
            high /= Math.Max(1, cHigh);
            double energy = Math.Min(1.0, Math.Sqrt(rmsSum / FFT_SIZE) * 3.2);

            // Adaptive beat / kick detection
            bassAvg = bassAvg * 0.94 + bass * 0.06;
            double beat = 0.0;
            if (bass > 0.18 && bass > bassAvg * 1.24 && (nowMs - lastBeatTime) > 150)
            {
                beat = Math.Min(1.0, (bass - bassAvg) * 3.8 + 0.35);
                lastBeatTime = nowMs;
            }
            lastBeatVal = Math.Max(beat, lastBeatVal * 0.80);

            sb.Clear();
            sb.Append("{\"b\":[");
            for (int i = 0; i < NUM_BANDS; i++)
            {
                if (i > 0) sb.Append(',');
                sb.Append(((int)Math.Round(smoothBands[i] * 1000)).ToString(CultureInfo.InvariantCulture));
            }
            sb.Append("],\"bass\":");
            sb.Append(bass.ToString("0.000", CultureInfo.InvariantCulture));
            sb.Append(",\"lowMid\":");
            sb.Append(lowMid.ToString("0.000", CultureInfo.InvariantCulture));
            sb.Append(",\"mid\":");
            sb.Append(mid.ToString("0.000", CultureInfo.InvariantCulture));
            sb.Append(",\"high\":");
            sb.Append(high.ToString("0.000", CultureInfo.InvariantCulture));
            sb.Append(",\"energy\":");
            sb.Append(energy.ToString("0.000", CultureInfo.InvariantCulture));
            sb.Append(",\"beat\":");
            sb.Append(lastBeatVal.ToString("0.000", CultureInfo.InvariantCulture));
            sb.Append('}');
            Console.WriteLine(sb.ToString());
        }

        static void FFT(double[] real, double[] imag)
        {
            int n = real.Length;
            int j = 0;
            for (int i = 0; i < n - 1; i++)
            {
                if (i < j)
                {
                    double tr = real[i]; real[i] = real[j]; real[j] = tr;
                    double ti = imag[i]; imag[i] = imag[j]; imag[j] = ti;
                }
                int k = n >> 1;
                while (k <= j) { j -= k; k >>= 1; }
                j += k;
            }

            for (int len = 2; len <= n; len <<= 1)
            {
                double ang = -2.0 * Math.PI / len;
                double wlenR = Math.Cos(ang);
                double wlenI = Math.Sin(ang);
                for (int i = 0; i < n; i += len)
                {
                    double wR = 1.0, wI = 0.0;
                    int half = len >> 1;
                    for (int k = 0; k < half; k++)
                    {
                        int uIdx = i + k;
                        int vIdx = uIdx + half;
                        double uR = real[uIdx], uI = imag[uIdx];
                        double vR = real[vIdx] * wR - imag[vIdx] * wI;
                        double vI = real[vIdx] * wI + imag[vIdx] * wR;
                        real[uIdx] = uR + vR;
                        imag[uIdx] = uI + vI;
                        real[vIdx] = uR - vR;
                        imag[vIdx] = uI - vI;
                        double nwR = wR * wlenR - wI * wlenI;
                        wI = wR * wlenI + wI * wlenR;
                        wR = nwR;
                    }
                }
            }
        }
    }
}
