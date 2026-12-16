"""Deform the clothing meshes with an as-rigid-as-possible local/global solve.

All lengths in metres. No material or source image is resampled. The labelling
pass supplies loose articulated targets and contact hints in the same frame.
"""
from pathlib import Path
import json
import sys

import numpy as np
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import splu

SRC = Path('tmp')/('table' if '--table' in sys.argv else 'chat' if '--chat' in sys.argv else 'audience')
LAB = Path('tools/seatlab')


def smooth(x, a, b):
    t = np.clip((x-a)/(b-a), 0, 1)
    return t*t*(3-2*t)


def solve(i):
    item = json.loads((SRC/f'{i}.json').read_text())
    raw = np.fromfile(SRC/f'{i}.bin', dtype='<f4')
    source, target, control = raw[:9*item['n']].reshape(3, -1, 3).astype('d')
    faces = raw[9*item['n']:].reshape(-1, 3).astype('i')
    # Texture seams duplicate points in the file. Join exactly matching
    # vertices before fitting so the resulting trouser leg stays closed.
    _, idx, rev = np.unique(np.rint(source*4000).astype('i'), axis=0, return_index=True, return_inverse=True)
    rev = rev.ravel()
    n = len(idx)
    v = source[idx]
    y = v[:, 1]/v[:, 1].max()
    q = target[idx].copy()
    hold, arm, leg = control[idx].T
    ref = q.copy()
    tri = rev[faces]
    edges = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    adj = csr_matrix((np.ones(edges.shape[0]), edges.T), shape=(n, n))
    ii, jj = (adj+adj.T).nonzero()
    u = v[ii]-v[jj]
    lens = np.linalg.norm(u, axis=-1)
    # A mild bias for the shorter edges avoids dimples where loose fabric
    # borders the more densely sampled wrists, collar and ankles.
    w = .62+.38*np.clip(.021/(.003+lens), .18, 2.5)
    adj = csr_matrix((w, (ii, jj)), shape=(n, n))
    strength = hold*3.48 + .021
    K = diags(strength+adj.sum(axis=1).A1)-adj
    L = splu(K.tocsc(), permc_spec='MMD_AT_PLUS_A')
    def scatter(delta):
        return np.column_stack([np.bincount(ii, x, minlength=n) for x in delta.T])
    # Inside the compressed seat, impose one-sided contact constraints. On
    # the outer face of each knee, the scan already supplies the rest radius.
    lap = (arm < .18) & (y > .324) & (y < .608)
    contact = lap & (ref[:, 2] < -.087)
    # Fix bent sleeve ends around their hand contacts, while leaving the
    # middle of a jacket and the upper trouser folds free to slide.
    for count in range(15):
        vq = q[ii]-q[jj]
        s = scatter(((w[:, None]*vq)[:, :, None]*u[:, None, :]).reshape(-1, 9))
        left, _, right = np.linalg.svd(s.reshape(-1, 3, 3))
        rot = left @ right
        wrong = np.linalg.det(rot) < 0
        if wrong.any():
            left[wrong, :, 2] *= -1
            rot[wrong] = left[wrong] @ right[wrong]
        fixed = np.einsum('nab,nb->na', (rot[ii]+rot[jj])*.5, u)
        q = L.solve(scatter(w[:, None]*fixed)+strength[:, None]*ref)
        q[contact, 1] = np.maximum(q[contact, 1], .499)
        q[contact, 2] = np.maximum(q[contact, 2], -.524)
    # Centre the sole a millimetre over the floor. Preserve the two feet's
    # independent toe-out angles and slight heel overhang.
    for side in [-1, 1]:
        shoe = (y < .19) & (side*v[:, 0] > 0)
        q[shoe, 1] += (.0015-q[shoe, 1].min())*(1-smooth(y[shoe], .051, .166))
    stretch = np.linalg.norm(q[ii]-q[jj], axis=-1)-lens
    if not np.isfinite(q).all():
        raise ArithmeticError(str(i))
    fitted = q[rev]
    if '--lab' in sys.argv:
        LAB.mkdir(exist_ok=True)
        fitted.astype('<f4').tofile(LAB/f'{i}-1.bin')
    fitted.astype('<f4').tofile(SRC/f'{i}.fitted')
    # Worn cloth is smooth across the UV cut. Preserve face detail and
    # tangent discontinuities from the source where deformation is rigid.
    rot[rev].astype('<f4').tofile(SRC/f'{i}.rot')
    stats = np.array([stretch.max(), np.percentile(stretch, 99), fitted[:, 1].min(), q[contact, 1].min()])
    print(f'{i:2}:', *(int(v) for v in np.rint(stats*1000)), flush=True)


if __name__ == '__main__':
    ids = [int(x) for x in sys.argv[1:] if x.isdigit()] or json.loads((SRC/'ids.json').read_text())
    for i in ids:
        solve(i)
