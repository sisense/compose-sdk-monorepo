#!/usr/bin/env sh
# Audits the production dependencies of every workspace for critical advisories (CI job `audit`).
#
#   exit 0   no critical advisory
#   exit 1   a critical advisory was found, or the audit broke for a reason other than the request
#   exit 75  the audit request failed on every attempt (an allowed failure in CI, so an npm outage
#            doesn't block every MR)
#
# Only a failed request is retried: a finding won't change on a rerun, and retrying it could end
# on a failed request that turns the block into a warning.
#
# Known limits of Yarn 3's `npm audit`:
#   - It can only call npm's legacy /audits/quick endpoint, which is being retired and returns
#     sporadic 502s.
#   - The request lists one version per package name. When a package is installed at several
#     versions, only one of them is checked.
#
# To unblock MRs after a new advisory, add its ID to `npmAuditIgnoreAdvisories` in .yarnrc.yml,
# with a link to the ticket that tracks the bump.
set -u

log="${AUDIT_LOG:-audit.log}"
attempts="${AUDIT_ATTEMPTS:-3}"
retry_delay="${AUDIT_RETRY_DELAY:-15}"
attempt=1

while :; do
  # Without --all, `yarn npm audit` checks only the root's own (empty) dependencies. One request
  # for all workspaces: per-workspace requests hit those 502s far more often.
  yarn npm audit --all --recursive --environment production --severity critical >"$log" 2>&1
  status=$?
  cat "$log"

  if grep -q 'Severity:' "$log"; then
    echo "Critical advisory found."
    exit 1
  fi
  if [ "$status" -eq 0 ] && grep -q 'No audit suggestions' "$log"; then
    exit 0
  fi
  # YN0035: the endpoint answered with an HTTP error. YN0001 RequestError: network failure.
  if ! grep -qE 'YN0035:|YN0001: RequestError:' "$log"; then
    echo "The audit failed for a reason other than the request (exit $status), see above."
    exit 1
  fi
  if [ "$attempt" -ge "$attempts" ]; then
    echo "The audit request failed $attempts times. Not blocking, the audit did not run."
    exit 75
  fi

  attempt=$((attempt + 1))
  echo "The audit request failed. Retrying in ${retry_delay}s (attempt $attempt of $attempts)."
  sleep "$retry_delay"
done
