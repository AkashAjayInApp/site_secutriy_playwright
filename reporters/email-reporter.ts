import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';

/**
 * Emails a results summary when a run finishes, with the HTML report attached.
 *
 * Configured entirely by env vars (.env locally, GitHub Secrets/Variables in CI):
 *   SMTP_HOST, SMTP_PORT (default 587; 465 = TLS), SMTP_USER, SMTP_PASS
 *   EMAIL_TO   comma-separated recipients
 *   EMAIL_FROM optional, defaults to SMTP_USER
 * Without SMTP_HOST and EMAIL_TO it does nothing, so runs never fail for lack of mail settings.
 *
 * List it AFTER the html reporter: reporters finish in order, so the report
 * file exists by the time this one attaches it.
 */

type Options = { reportDir?: string };

type Row = { project: string; title: string; status: string; duration: number; error?: string };

const ICON: Record<string, string> = { passed: '✅', failed: '❌', flaky: '⚠️', skipped: '⏭️' };

class EmailReporter implements Reporter {
  private root?: Suite;
  private config?: FullConfig;
  private readonly reportDir: string;

  constructor(options: Options = {}) {
    this.reportDir = options.reportDir ?? 'playwright-report';
  }

  printsToStdio() {
    return false;
  }

  onBegin(config: FullConfig, suite: Suite) {
    this.config = config;
    this.root = suite;
  }

  async onEnd(result: FullResult) {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_TO, EMAIL_FROM } = process.env;
    if (!SMTP_HOST || !EMAIL_TO) return;

    const rows = (this.root?.allTests() ?? []).map(toRow);
    const count = (s: string) => rows.filter((r) => r.status === s).length;
    const passed = count('passed');
    const failed = count('failed');
    const flaky = count('flaky');
    const skipped = count('skipped');
    const projects = [...new Set(rows.map((r) => r.project))].filter((p) => p !== 'setup');
    const env = process.env.BASE_URL ?? this.config?.projects[0]?.use.baseURL ?? '';
    const runUrl = githubRunUrl();

    const runPassed = result.status === 'passed';
    let verdict = result.status.toUpperCase();
    if (runPassed) verdict = flaky ? 'PASSED (flaky)' : 'PASSED';
    const subject = `[E2E] ${runPassed ? '✅' : '❌'} ${verdict}: ${passed}/${rows.length - skipped} passed` +
      (projects.length ? ` (${projects.join(', ')})` : '');

    const problems = rows.filter((r) => r.status === 'failed' || r.status === 'flaky');
    const problemsHeading = flaky ? 'Failures and flaky tests' : 'Failures';
    const problemsSection = problems.length
      ? `<h3 style="margin:16px 0 6px">${problemsHeading}</h3>${table(problems, true)}`
      : '';
    const html = `
<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#222">
  <h2 style="margin:0 0 8px">E2E test results: ${esc(verdict)}</h2>
  <table cellpadding="6" style="border-collapse:collapse;margin-bottom:12px">
    ${kv('Environment', env)}
    ${kv('Browsers', projects.join(', ') || '-')}
    ${kv('Duration', fmtDuration(result.duration))}
    ${kv('Started', result.startTime.toISOString().replace('T', ' ').slice(0, 19) + ' UTC')}
    ${kv('Result', `${passed} passed, ${failed} failed, ${flaky} flaky, ${skipped} skipped (${rows.length} total)`)}
    ${runUrl ? kv('CI run', `<a href="${runUrl}">${runUrl}</a>`, true) : ''}
  </table>
  ${problemsSection}
  <h3 style="margin:16px 0 6px">All tests</h3>
  ${table(rows, false)}
  <p style="color:#666;margin-top:16px">The full HTML report is attached${runUrl ? '; screenshots, videos and traces are in the CI run artifacts' : ''}.</p>
</div>`;

    const reportFile = path.resolve(this.reportDir, 'index.html');
    const attachments = fs.existsSync(reportFile)
      ? [{ filename: 'playwright-report.html', path: reportFile }]
      : [];

    const port = Number(SMTP_PORT ?? 587);
    try {
      const transport = nodemailer.createTransport({
        host: SMTP_HOST,
        port,
        secure: port === 465,
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
      });
      await transport.sendMail({ from: EMAIL_FROM || SMTP_USER, to: EMAIL_TO, subject, html, attachments });
      console.log(`[email-reporter] Results emailed to ${EMAIL_TO}`);
    } catch (err) {
      // A mail problem must not change the test outcome; just report it.
      console.error(`[email-reporter] Could not send the results email: ${(err as Error).message}`);
    }
  }
}

function toRow(test: TestCase): Row {
  const last = test.results[test.results.length - 1];
  const outcome = test.outcome();
  const STATUS_BY_OUTCOME: Record<string, string> = { expected: 'passed', unexpected: 'failed' };
  const status = STATUS_BY_OUTCOME[outcome] ?? outcome; // 'flaky' and 'skipped' keep their names
  const error = status === 'failed' || status === 'flaky'
    ? test.results.map((r) => r.error?.message).find(Boolean)
    : undefined;
  return {
    project: test.parent.project()?.name ?? '',
    title: test.titlePath().slice(3).join(' › '), // drop root, project and file
    status,
    duration: last?.duration ?? 0,
    error: error ? stripAnsi(error).split('\n').slice(0, 4).join('\n') : undefined,
  };
}

function table(rows: Row[], withErrors: boolean) {
  const th = (t: string) => `<th style="text-align:left;border-bottom:2px solid #ccc;padding:6px">${t}</th>`;
  const body = rows.map((r) => `
    <tr>
      <td style="padding:6px;border-bottom:1px solid #eee">${ICON[r.status] ?? ''} ${esc(r.status)}</td>
      <td style="padding:6px;border-bottom:1px solid #eee">${esc(r.project)}</td>
      <td style="padding:6px;border-bottom:1px solid #eee">${esc(r.title)}${withErrors && r.error
        ? `<pre style="margin:4px 0 0;white-space:pre-wrap;color:#b00020;font-size:12px">${esc(r.error)}</pre>` : ''}</td>
      <td style="padding:6px;border-bottom:1px solid #eee;white-space:nowrap">${fmtDuration(r.duration)}</td>
    </tr>`).join('');
  return `<table style="border-collapse:collapse;width:100%">${th('Status')}${th('Browser')}${th('Test')}${th('Time')}${body}</table>`;
}

function kv(key: string, value: string, raw = false) {
  return `<tr><td style="color:#666;padding:2px 12px 2px 0">${key}</td><td style="padding:2px 0"><b>${raw ? value : esc(value)}</b></td></tr>`;
}

function githubRunUrl() {
  const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
  return GITHUB_SERVER_URL && GITHUB_REPOSITORY && GITHUB_RUN_ID
    ? `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`
    : '';
}

function fmtDuration(ms: number) {
  const s = Math.round(ms / 100) / 10;
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}

const stripAnsi = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export default EmailReporter;
