"""
Subprocess-based Python code executor.
Runs agent-generated matplotlib/seaborn code safely with a timeout.
"""
import subprocess
import sys
import os
import re
import tempfile
import logging
from config import settings

logger = logging.getLogger(__name__)


def execute_python_code(
    code: str,
    file_vars: dict[str, str],
    output_dir: str,
    timeout: int | None = None,
) -> dict:
    """
    Execute Python code in a subprocess.

    Args:
        code: Python source code string
        file_vars: dict mapping variable_name → csv_file_path
        output_dir: directory where graphs should be saved
        timeout: seconds before killing the process

    Returns:
        {
            "success": bool,
            "stdout": str,
            "stderr": str,
            "saved_graphs": list[str],  # full paths of saved PNGs
            "error": str | None,
        }
    """
    if timeout is None:
        timeout = settings.code_exec_timeout

    os.makedirs(output_dir, exist_ok=True)

    # Build a preamble that defines file path variables and imports
    var_assignments = "\n".join(
        f'{var} = r"{path}"' for var, path in file_vars.items()
    )
    output_dir_escaped = output_dir.replace("\\", "/")

    preamble = f"""
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use('Agg')  # non-interactive backend
import matplotlib.pyplot as plt
import seaborn as sns
import os
import warnings
warnings.filterwarnings('ignore')

sns.set_theme(style='darkgrid', palette='husl')
output_dir = r"{output_dir}"
os.makedirs(output_dir, exist_ok=True)

{var_assignments}
"""
    full_code = preamble + "\n" + code

    # Write to a temp file
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".py", delete=False, encoding="utf-8"
    ) as tmp:
        tmp.write(full_code)
        tmp_path = tmp.name

    try:
        result = subprocess.run(
            [sys.executable, tmp_path],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        stdout = result.stdout or ""
        stderr = result.stderr or ""
        success = result.returncode == 0

        # Parse saved graph filenames from stdout
        saved_graphs = []
        for line in stdout.splitlines():
            m = re.match(r"GRAPH_SAVED:(.+\.png)", line.strip())
            if m:
                fname = m.group(1).strip()
                full_path = os.path.join(output_dir, fname)
                if os.path.exists(full_path):
                    saved_graphs.append(full_path)

        # Strictly rely on explicit LLM prints to avoid pulling old session graphs

        return {
            "success": success,
            "stdout": stdout,
            "stderr": stderr[:2000] if stderr else "",
            "saved_graphs": saved_graphs,
            "error": stderr[:500] if not success else None,
        }

    except subprocess.TimeoutExpired:
        logger.error(f"Code execution timed out after {timeout}s")
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Execution timed out after {timeout} seconds",
            "saved_graphs": [],
            "error": f"Timeout after {timeout}s",
        }
    except Exception as e:
        logger.exception("Code execution failed")
        return {
            "success": False,
            "stdout": "",
            "stderr": str(e),
            "saved_graphs": [],
            "error": str(e),
        }
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass
