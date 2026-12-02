# Separació de veu amb un model MDX-Net (Kim_Vocal_2.onnx) — inferència pròpia amb numpy + onnxruntime
import numpy as np, onnxruntime as ort, soundfile as sf, sys, time
model, inp, out = sys.argv[1], sys.argv[2], sys.argv[3]
N_FFT, HOP, DIM_F, DIM_T, COMP = 7680, 1024, 3072, 256, 1.009
NB = N_FFT // 2 + 1
CHUNK = HOP * (DIM_T - 1); TRIM = N_FFT // 2; GEN = CHUNK - 2 * TRIM
win = (0.5 - 0.5 * np.cos(2 * np.pi * np.arange(N_FFT) / N_FFT)).astype(np.float32)   # hann periòdica
def stft(x):  # x [2, CHUNK] -> [2, NB, DIM_T] complex (center=True, reflect)
    xp = np.pad(x, ((0, 0), (N_FFT // 2, N_FFT // 2)), mode='reflect')
    nfr = 1 + (xp.shape[1] - N_FFT) // HOP
    idx = np.arange(N_FFT)[None, :] + HOP * np.arange(nfr)[:, None]
    fr = xp[:, idx] * win            # [2, nfr, N_FFT]
    return np.fft.rfft(fr, axis=-1).transpose(0, 2, 1)   # [2, NB, nfr]
def istft(S, length):  # S [2, NB, nfr]
    fr = np.fft.irfft(S.transpose(0, 2, 1), n=N_FFT, axis=-1) * win   # [2, nfr, N_FFT]
    nfr = fr.shape[1]; L = N_FFT + HOP * (nfr - 1)
    y = np.zeros((2, L), np.float64); wsum = np.zeros(L, np.float64)
    for i in range(nfr):
        y[:, i * HOP:i * HOP + N_FFT] += fr[:, i]; wsum[i * HOP:i * HOP + N_FFT] += win ** 2
    y /= np.maximum(wsum, 1e-8)
    return y[:, N_FFT // 2:N_FFT // 2 + length]
mix, sr = sf.read(inp, always_2d=True); mix = mix.T.astype(np.float32)
assert sr == 44100, sr
n = mix.shape[1]; pad = GEN - n % GEN
mp = np.concatenate([np.zeros((2, TRIM), np.float32), mix, np.zeros((2, pad), np.float32), np.zeros((2, TRIM), np.float32)], 1)
so = ort.SessionOptions(); so.intra_op_num_threads = 2
sess = ort.InferenceSession(model, so, providers=['CPUExecutionProvider'])
outs = []; t0 = time.time()
for i in range(0, n + pad, GEN):
    w = mp[:, i:i + CHUNK]
    S = stft(w)                                     # [2, NB, 256]
    X = np.stack([S.real, S.imag], 1).reshape(1, 4, NB, DIM_T)[:, :, :DIM_F].astype(np.float32)   # L.re L.im R.re R.im
    Y = sess.run(None, {'input': X})[0]             # [1, 4, DIM_F, 256]
    Y = np.concatenate([Y, np.zeros((1, 4, NB - DIM_F, DIM_T), np.float32)], 2).reshape(2, 2, NB, DIM_T)
    Sc = Y[:, 0] + 1j * Y[:, 1]
    y = istft(Sc, CHUNK)
    outs.append(y[:, TRIM:-TRIM])
    print(f'{i/(n+pad)*100:5.1f}%  {time.time()-t0:.0f}s', flush=True)
voc = np.concatenate(outs, 1)[:, :n] * COMP
sf.write(out, voc.T, sr, subtype='PCM_16')
print('fet', voc.shape, time.time() - t0)
