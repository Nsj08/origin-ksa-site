import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

test('offline moderator records only consented sessions and exports private CSVs', async ({ page, context }) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'origin-recorder-test-'));
  const recorder = new URL('../../tools/buyer-pilot/index.html', import.meta.url);
  const calculator = new URL('../../scripts/buyer_pilot.py', import.meta.url);
  const external: string[] = [];
  const downloads: string[] = [];
  page.on('request', request => {
    if (/^https?:/.test(request.url())) external.push(request.url());
  });
  page.on('download', file => downloads.push(file.suggestedFilename()));
  const sid = page.locator('#sid');
  const share = page.locator('#share');
  const save = page.locator('#save');
  const task = page.locator('.task').first();
  try {
    await context.setOffline(true);
    await page.goto(recorder.href);
    await expect(page.locator('#task-list select')).toHaveCount(3);
    await expect(sid).toBeDisabled();
    await expect(share).toBeDisabled();
    await expect(save).toBeDisabled();

    for (const [code, business, sharing] of [['T901','B901','no'],['T902','B902','yes']]) {
      await page.locator('#consent').check();
      await expect(share).toHaveValue('');
      await sid.fill(code);
      await page.locator('#bid').fill(business);
      await page.locator('#date').fill('2025-03-01');
      await page.locator('#version').fill('recorder-test');
      await page.locator('#locale').selectOption('ar');
      await page.locator('#device').selectOption('phone');
      await page.locator('#task1').selectOption('success');
      await page.locator('#task2').selectOption('assisted');
      await page.locator('#task3').selectOption('skipped');
      await save.click();
      await expect(share).toBeFocused();
      await share.selectOption(sharing);
      await sid.fill('invalid');
      await save.click();
      await expect(sid).toBeFocused();
      await sid.fill(code);
      await task.getByRole('button').first().click();
      await expect(page.locator('.task').nth(1).getByRole('button').first()).toBeDisabled();
      await save.click();
      await expect(page.locator('#status')).not.toHaveText('');
      await page.locator('#language').click();
      await expect(page.locator('html')).toHaveAttribute('dir', code === 'T901' ? 'rtl' : 'ltr');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(sid).toHaveValue(code);
      await expect(share).toHaveValue(sharing);
      await task.getByRole('button').first().click();
      await expect(task.locator('output')).toHaveText(/^[0-9]+:[0-9]{2}$/);
      if (code === 'T901') {
        await task.getByRole('button').nth(1).click();
        await expect(task.locator('output')).not.toHaveText(/^[0-9]+:[0-9]{2}$/);
        await task.getByRole('button').first().click();
        await task.getByRole('button').first().click();
      }
      const pending = page.waitForEvent('download');
      await save.click();
      const file = await pending;
      expect(file.suggestedFilename()).toBe(code+'.csv');
      const dest = path.join(directory, file.suggestedFilename());
      await file.saveAs(dest);
      const lines = readFileSync(dest,'utf8').trimEnd().split(/\r?\n/);
      expect(lines).toHaveLength(2);
      const values = lines[1].split(',');
      const row = Object.fromEntries(lines[0].split(',').map((key,i)=>[key,values[i]]));
      expect(row).toMatchObject({session_id:code,business_id:business,consent:'yes',share_aggregate:sharing,
        task1:'success',task2:'assisted',task2_seconds:'',task3:'skipped',task3_seconds:'',notes:''});
      expect(Number(row.task1_seconds)).toBeGreaterThan(0);
      await page.locator('#consent').uncheck();
      await expect(sid).toHaveValue('');
      await expect(sid).toBeDisabled();
      await expect(share).toHaveValue('');
      await expect(task.locator('output')).not.toHaveText(/^[0-9]+:[0-9]{2}$/);
    }

    await page.locator('#consent').check();
    await sid.fill('T903');
    page.once('dialog', dialog=>dialog.dismiss());
    await page.locator('#clear').click();
    await expect(sid).toHaveValue('T903');
    page.once('dialog', dialog=>dialog.accept());
    await page.locator('#clear').click();
    await expect(sid).toHaveValue('');
    await expect(save).toBeDisabled();

    const summary = execFileSync('python3',[fileURLToPath(calculator),directory,'--version','recorder-test'],{encoding:'utf8'});
    const result = JSON.parse(summary);
    expect(result).toMatchObject({sessions:1,businesses:1,tasks:{
      find_group:{success:1,attempted:1,timed_successes:1},
      check_evidence:{assisted:1,timed_successes:0},
      prepare_enquiry:{attempted:0,skipped:1},
    }});
    expect(summary).not.toMatch(/T901|T902|B901|B902|session_id|business_id|notes/);
    expect(downloads).toEqual(['T901.csv','T902.csv']);
    expect(external).toEqual([]);
    const storage = await context.storageState({indexedDB:true});
    const sessionItems = await page.evaluate(()=>{
      try { return sessionStorage.length; }
      catch (error) { if (error instanceof DOMException && error.name === 'SecurityError') return 0; throw error; }
    });
    expect(sessionItems).toBe(0);
    for (const origin of storage.origins) {
      if ('indexedDB' in origin) expect(origin.indexedDB).toEqual([]);
    }
    expect(storage.cookies).toEqual([]);
    expect(storage.origins.flatMap(origin=>origin.localStorage)).toEqual([]);
    await page.reload();
    await expect(sid).toHaveValue('');
    await expect(page.locator('#consent')).not.toBeChecked();
  } finally {
    rmSync(directory,{recursive:true,force:true});
  }
});
