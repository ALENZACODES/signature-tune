#!/usr/bin/env bash
# hook-run.sh NAME CMD...
#
# Runs a hook command and records one evidence line per run. It runs the given
# command, captures its output, appends a single summary line to
# evidence/hook-runs.log, and exits with the command's own exit code so the hook
# still reports success or failure normally.
#
# The log line holds: local time, hook name, exit code, and a short summary. For
# the test runner the summary carries the pass and fail counts parsed from the
# Node test runner output. Nothing is ever hand written into the log.

set -u

name="${1:-unknown}"
shift || true

# Resolve the repository root from this script's location, so the log path is
# stable no matter where the hook runs the command from.
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "${script_dir}/.." && pwd)"
log_dir="${repo_root}/evidence"
log_file="${log_dir}/hook-runs.log"
mkdir -p "${log_dir}"

# Run the command, capturing combined output while still exiting with its code.
output_file="$(mktemp)"
trap 'rm -f "${output_file}"' EXIT

"$@" >"${output_file}" 2>&1
code=$?

# Build a short summary from the captured output.
summary=""
# Node test runner prints "# pass N" and "# fail N" or "ℹ pass N" / "ℹ fail N".
pass="$(grep -Eo '(# |ℹ )pass [0-9]+' "${output_file}" | grep -Eo '[0-9]+' | tail -1)"
fail="$(grep -Eo '(# |ℹ )fail [0-9]+' "${output_file}" | grep -Eo '[0-9]+' | tail -1)"
if [ -n "${pass}" ] || [ -n "${fail}" ]; then
  summary="pass=${pass:-0} fail=${fail:-0}"
else
  # Fall back to the last non-empty line of output, trimmed to one line.
  summary="$(grep -v '^[[:space:]]*$' "${output_file}" | tail -1 | tr -d '\r' | cut -c1-160)"
fi
if [ -z "${summary}" ]; then
  summary="(no output)"
fi

timestamp="$(date '+%Y-%m-%d %H:%M:%S %z')"
printf '%s\t%s\texit=%d\t%s\n' "${timestamp}" "${name}" "${code}" "${summary}" >>"${log_file}"

# Pass the command output through so the hook report still shows it.
cat "${output_file}"

exit "${code}"
