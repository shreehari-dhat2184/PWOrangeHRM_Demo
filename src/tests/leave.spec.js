const { test, expect } = require('../fixtures/test');
const { employeeData } = require('../data/test-data');

test('LEAVE-01 | apply-leave form is usable or reports no balance', async ({ app, page }) => {
  await app.leave.openLeaveModule();
  await app.leave.openApplyLeave();
  await expect(page.getByRole('heading', { name: 'Apply Leave' })).toBeVisible();

  // The public demo sometimes has no leave types with a balance for Admin,
  // in which case the form is replaced by a message after a second async load.
  // Wait for that final state before trying to use the form.
  const noBalance = page.getByText('No Leave Types with Leave Balance', { exact: true });
  const noBalanceShown = await noBalance
    .waitFor({ state: 'visible', timeout: 20_000 })
    .then(() => true)
    .catch(() => false);
  if (noBalanceShown) {
    await expect(noBalance).toBeVisible();
    return;
  }

  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByText('Required', { exact: true }).first()).toBeVisible();
});

test('LEAVE-02 | PIM-created employee is available for leave assignment', async ({ app, page }) => {
  const data = employeeData();
  await app.pim.openAddEmployee();
  const employeeId = data.employeeId;

  try {
    await app.pim.saveEmployee(data);
    await app.leave.openAssignLeave();
    await app.leave.selectEmployee(data.fullName);

    await expect(page.getByRole('textbox', { name: 'Type for hints...' }))
      .toHaveValue(new RegExp(data.firstName));
  } finally {
    await app.pim.deleteEmployeeById(employeeId, data);
  }
});
