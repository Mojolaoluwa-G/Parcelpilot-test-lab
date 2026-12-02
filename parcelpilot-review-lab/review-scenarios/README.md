# Deliberately flawed PR exercises

Apply each `.patch` separately on a fresh branch from `main`. These patches are intentionally defective. The point is to evaluate whether a reviewer can identify the failure mechanism and communicate a useful, evidence-based finding.

Suggested prompt to your code-review tool: review the PR for correctness, security, reliability, performance, and operational risks. Prioritize actionable defects over style preferences.

Do not apply these patches to a production system.
