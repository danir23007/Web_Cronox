const cp = require('node:child_process');
(async () => {
  const credential = cp.spawnSync('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\npath=danir23007/Web_Cronox.git\n\n', encoding: 'utf8', windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  const token = credential.stdout?.split('\n').find(line => line.startsWith('password='))?.slice(9).trim();
  if (!token) throw new Error('GITHUB_AUTH_UNAVAILABLE');
  const [method = 'GET', resource = '/pages', body] = process.argv.slice(2);
  const payload = body && require('node:fs').existsSync(body) ? require('node:fs').readFileSync(body, 'utf8') : body;
  const response = await fetch(`https://api.github.com/repos/danir23007/Web_Cronox${resource}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }, body: payload });
  if (!response.ok) { console.error(JSON.stringify({status:response.status,requestId:response.headers.get('x-github-request-id'),body:await response.text()})); throw new Error(`GITHUB_${response.status}:${resource}`); }
  if (response.status === 204) { console.log(JSON.stringify({ status: 204, resource })); return; }
  if (resource.endsWith('/logs')) { require('node:fs').writeFileSync(require('node:path').join(__dirname, 'workflow-job.log'), await response.text()); console.log('Workflow job log saved locally; private contents not printed.'); return; }
  const data = await response.json();
  if (resource === '/pages') console.log(JSON.stringify({ build_type: data.build_type, status: data.status, html_url: data.html_url }));
  else if (data.workflow_runs) console.log(JSON.stringify(data.workflow_runs.map(run => ({ id: run.id, event: run.event, status: run.status, conclusion: run.conclusion, sha: run.head_sha, url: run.html_url, created_at: run.created_at }))));
  else if (data.jobs) console.log(JSON.stringify(data.jobs.map(job => ({ id: job.id, name: job.name, status: job.status, conclusion: job.conclusion, steps: job.steps?.map(step => ({ name: step.name, status: step.status, conclusion: step.conclusion })) }))));
  else if (resource.endsWith('/logs')) console.log(data);
  else console.log(JSON.stringify({ id: data.id, status: data.status, conclusion: data.conclusion, sha: data.head_sha, url: data.html_url }));
})().catch(error => { console.error(error.message); process.exitCode = 1; });

