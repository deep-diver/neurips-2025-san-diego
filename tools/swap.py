"""Exchange a completed staging directory with the corresponding local build."""
from ctypes import CDLL, c_char_p, c_uint, c_int, get_errno
from os import fsencode, strerror
from pathlib import Path
import sys


def install(stage: Path, dest: Path):
    if not stage.is_dir() or stage.is_symlink() or dest.is_symlink():
        raise ValueError("Only regular directories may be exchanged")
    if not dest.exists():
        stage.rename(dest)
        return
    if not dest.is_dir():
        raise ValueError("The destination must be a directory")
    libc = CDLL(None, use_errno=True)
    # macOS sys/stdio.h RENAME_SWAP and Linux RENAME_EXCHANGE.
    if sys.platform == "darwin":
        call = libc.renamex_np
        call.argtypes = (c_char_p, c_char_p, c_uint)
        result = call(fsencode(stage), fsencode(dest), 2)
    elif sys.platform.startswith("linux") and hasattr(libc, "renameat2"):
        call = libc.renameat2
        call.argtypes = (c_int, c_char_p, c_int, c_char_p, c_uint)
        result = call(-100, fsencode(stage), -100, fsencode(dest), 2)
    else:
        raise NotImplementedError
    if result:
        err = get_errno()
        raise OSError(err, strerror(err))


if __name__ == "__main__":
    install(Path(sys.argv[1]), Path(sys.argv[2]))
