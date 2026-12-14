"""Helpers shared by the evaluation scripts and the test suite (read-only)."""

import csv
import ctypes
import os
import platform
import sys
from pathlib import Path

import numpy as np
import pandas as pd


PROJECT_DIR = Path(__file__).resolve().parent.parent
EVALUATION_DIR = PROJECT_DIR / "evaluation"
RESULTS_DIR = EVALUATION_DIR / "results"
QUERY_DIR = EVALUATION_DIR / "queries"          # local only, not committed
QUERY_SET_CSV = EVALUATION_DIR / "query_set.csv"

SEED = 42


def read_styles(path=PROJECT_DIR / "dataset" / "styles.csv"):
    """Read the Kaggle styles.csv without dropping rows.

    22 lines have an unquoted comma inside productDisplayName (the last
    column), so a plain CSV parser sees too many fields and pandas'
    on_bad_lines="skip" would drop them. The extra fields are joined back
    into the name instead.
    """
    with open(path, encoding="utf-8", newline="") as handle:
        reader = csv.reader(handle)
        header = next(reader)
        last = len(header) - 1
        rows = [row[:last] + [",".join(row[last:])] for row in reader if row]
    styles = pd.DataFrame(rows, columns=header)
    styles["id"] = styles["id"].astype(np.int64)
    return styles


# --- Hardware and memory (Windows API via ctypes; no extra packages) ------

class _ProcessMemoryCounters(ctypes.Structure):
    _fields_ = [
        ("cb", ctypes.c_ulong),
        ("PageFaultCount", ctypes.c_ulong),
        ("PeakWorkingSetSize", ctypes.c_size_t),
        ("WorkingSetSize", ctypes.c_size_t),
        ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPagedPoolUsage", ctypes.c_size_t),
        ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
        ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
        ("PagefileUsage", ctypes.c_size_t),
        ("PeakPagefileUsage", ctypes.c_size_t),
    ]


def process_memory_mb():
    """Return (current, peak) resident memory of this process in MB, or (None, None)."""
    if sys.platform == "win32":
        from ctypes import wintypes

        kernel32, psapi = ctypes.windll.kernel32, ctypes.windll.psapi
        # Declare types: the default int return type would truncate the 64-bit handle
        kernel32.GetCurrentProcess.restype = wintypes.HANDLE
        psapi.GetProcessMemoryInfo.argtypes = [
            wintypes.HANDLE, ctypes.POINTER(_ProcessMemoryCounters), wintypes.DWORD]
        psapi.GetProcessMemoryInfo.restype = wintypes.BOOL

        counters = _ProcessMemoryCounters()
        counters.cb = ctypes.sizeof(counters)
        ok = psapi.GetProcessMemoryInfo(kernel32.GetCurrentProcess(), ctypes.byref(counters), counters.cb)
        if ok:
            return counters.WorkingSetSize / 2**20, counters.PeakWorkingSetSize / 2**20
        return None, None
    try:
        import resource
        peak_kb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        return None, peak_kb / 1024
    except Exception:
        return None, None


def _cpu_name():
    if sys.platform == "win32":
        try:
            import winreg
            key = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"HARDWARE\DESCRIPTION\System\CentralProcessor\0")
            return winreg.QueryValueEx(key, "ProcessorNameString")[0].strip()
        except OSError:
            pass
    return platform.processor() or "unknown"


def _total_ram_gb():
    if sys.platform == "win32":
        class MemoryStatus(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                ("ullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]
        status = MemoryStatus()
        status.dwLength = ctypes.sizeof(status)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(status)):
            return round(status.ullTotalPhys / 2**30, 1)
    return None


def environment_info():
    import torch
    import torchvision

    cuda = torch.cuda.is_available()
    return {
        "os": platform.platform(),
        "cpu": _cpu_name(),
        "logical_cpus": os.cpu_count(),
        "ram_gb": _total_ram_gb(),
        "python": platform.python_version(),
        "torch": torch.__version__,
        "torchvision": torchvision.__version__,
        "numpy": np.__version__,
        "pandas": pd.__version__,
        "cuda_available": cuda,
        "device_used": "cuda" if cuda else "cpu",
        "gpu": torch.cuda.get_device_name(0) if cuda else None,
        "torch_threads": torch.get_num_threads(),
    }
