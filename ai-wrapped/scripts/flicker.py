# python3 flicker.py folder fps out.png : finds single pictures that differ from both neighbours while the neighbours agree.
# That is a picture taken before everything was drawn, and it shows in the video as a flash. Saves each one between its neighbours, to look at.
import glob, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

def small(f): return np.asarray(Image.open(f).convert('RGB').resize((90, 112), 2), dtype=np.int16)

if __name__ == '__main__':
    F = sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))); fps = float(sys.argv[2])
    with Pool(min(6, os.cpu_count() or 2)) as p: A = np.stack(p.map(small, F, chunksize=40))
    far = lambda x, y: (np.abs(x - y).max(-1) > 60).mean((-1, -2))
    a, b, c = far(A[1:-1], A[:-2]), far(A[1:-1], A[2:]), far(A[:-2], A[2:]); m = np.minimum(a, b)
    bad = [int(i) + 1 for i in np.where((m > .012) & (c < m * .55))[0]]
    if not bad: print('No flicker found.'); sys.exit()
    S = Image.new('RGB', (3 * 278, min(len(bad), 20) * 348), (120, 120, 120))
    for y, i in enumerate(bad[:20]):
        for x, j in enumerate((i - 1, i, i + 1)): S.paste(Image.open(F[j]).convert('RGB').resize((270, 338)), (x * 278 + 4, y * 348 + 5))
    S.save(sys.argv[3])
    print(len(bad), 'odd pictures, at', ', '.join(f'{i / fps:.2f}s' for i in bad[:20]) + '. Look at', sys.argv[3] + ': the middle one of each row is the odd one. Small round shapes sliding past can be a false alarm. Something missing is a real fault.')
