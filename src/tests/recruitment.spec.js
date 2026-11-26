const { test, expect } = require('../fixtures/test');
const { recruitmentData, nonexistentVacancyName } = require('../data/test-data');

// Recruitment workflows create a vacancy and candidate and walk them through
// several application stages, so they need more than the suite's 60s default.
test.setTimeout(120_000);

async function expectApplicationStatus(page, status) {
  await expect(page.getByText(`Status: ${status}`, { exact: true })).toBeVisible();
}

async function createManager(app, data) {
  await app.pim.openAddEmployee();
  await app.pim.saveEmployee(data.manager);
}

async function deleteManager(app, data) {
  await app.pim.deleteEmployeeById(data.manager.employeeId, data.manager);
}

test('REC-01 | candidates page opens with search and add controls', async ({ app, page }) => {
  await app.recruitment.openCandidates();

  await expect(page.getByRole('heading', { name: 'Candidates', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
  await expect(page.getByText('Candidate Name', { exact: true })).toBeVisible();
});

test('REC-02 | vacancies page opens with records table and add control', async ({ app, page }) => {
  await app.recruitment.openVacancies();

  await expect(page.getByRole('heading', { name: 'Vacancies', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
  await expect(page.getByText('Vacancy', { exact: true }).first()).toBeVisible();
});

test('REC-03 | top tabs switch between Candidates and Vacancies', async ({ app, page }) => {
  await app.recruitment.openCandidates();

  await app.recruitment.switchTab('Vacancies');
  await expect(page).toHaveURL(/\/recruitment\/viewJobVacancy/);
  await expect(page.getByRole('heading', { name: 'Vacancies', exact: true })).toBeVisible();

  await app.recruitment.switchTab('Candidates');
  await expect(page).toHaveURL(/\/recruitment\/viewCandidates/);
  await expect(page.getByRole('heading', { name: 'Candidates', exact: true })).toBeVisible();
});

test('REC-04 | blank vacancy form shows required validation', async ({ app, page }) => {
  await app.recruitment.openAddVacancy();
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await expect(page.getByText('Required', { exact: true })).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Add Vacancy' })).toBeVisible();
});

test('REC-05 | vacancy can be created, found, updated, and removed', async ({ app, page }) => {
  const data = recruitmentData();
  let managerCreated = false;
  let vacancyCreated = false;

  try {
    await createManager(app, data);
    managerCreated = true;
    await app.recruitment.createVacancy(data);
    vacancyCreated = true;
    await app.recruitment.searchVacancies(data.vacancyName);

    const row = app.recruitment.vacancyRow(data.vacancyName);
    await expect(row).toBeVisible();
    await expect(row).toContainText(data.jobTitle);
    await expect(row).toContainText('Active');

    await app.recruitment.openVacancyForEdit(data.vacancyName);
    await expect(page.getByRole('heading', { name: 'Edit Vacancy' })).toBeVisible();
    await app.recruitment.setVacancyStatus(false);

    await app.recruitment.searchVacancies(data.vacancyName);
    await expect(row).toBeVisible();
    await expect(row).toContainText('Closed');
  } finally {
    if (vacancyCreated) {
      await app.recruitment.deleteVacancy(data.vacancyName);
    }
    if (managerCreated) {
      await deleteManager(app, data);
    }
  }
});

test('REC-06 | vacancy filter returns only the selected vacancy', async ({ app, page }) => {
  const data = recruitmentData();
  const otherVacancy = nonexistentVacancyName();
  let managerCreated = false;
  let vacancyCreated = false;

  try {
    await createManager(app, data);
    managerCreated = true;
    await app.recruitment.createVacancy(data);
    vacancyCreated = true;
    await app.recruitment.searchVacancies(data.vacancyName);

    await expect(app.recruitment.vacancyRow(data.vacancyName)).toBeVisible();
    await expect(app.recruitment.vacancyRow(otherVacancy)).toHaveCount(0);
  } finally {
    if (vacancyCreated) {
      await app.recruitment.deleteVacancy(data.vacancyName);
    }
    if (managerCreated) {
      await deleteManager(app, data);
    }
  }
});

test('REC-07 | blank candidate form shows required validation', async ({ app, page }) => {
  await app.recruitment.openAddCandidate();
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await expect(page.getByText('Required', { exact: true })).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Add Candidate' })).toBeVisible();
});

test('REC-08 | candidate can be created, found, viewed, and removed', async ({ app, page }) => {
  const data = recruitmentData();

  try {
    await app.recruitment.createCandidate({ ...data, vacancyName: null });
    await app.recruitment.openCandidateFromList(data);

    await expect(page.getByRole('heading', { name: 'Candidate Profile' })).toBeVisible();
    const emailGroup = page
      .locator('.oxd-input-group')
      .filter({ has: page.locator('label:text-is("Email")') });
    await expect(emailGroup.locator('input')).toHaveValue(data.email);
  } finally {
    await app.recruitment.deleteCandidate(data);
  }
});

test('REC-09 | candidate moves from application initiated to hired', async ({ app, page }) => {
  const data = recruitmentData();
  let managerCreated = false;
  let vacancyCreated = false;
  let candidateId;

  try {
    await createManager(app, data);
    managerCreated = true;
    await app.recruitment.createVacancy(data);
    vacancyCreated = true;
    await app.recruitment.createCandidate({ ...data, vacancyName: data.vacancyName });
    candidateId = await app.recruitment.openCandidateFromList(data);

    await expectApplicationStatus(page, 'Application Initiated');

    await app.recruitment.applyStatus('Shortlist');
    await app.recruitment.openCandidateProfile(candidateId);
    await expectApplicationStatus(page, 'Shortlisted');

    await app.recruitment.scheduleInterview(data);
    await app.recruitment.openCandidateProfile(candidateId);
    await expectApplicationStatus(page, 'Interview Scheduled');
    await expect(page.locator('body')).toContainText(data.interviewTitle);

    await app.recruitment.applyStatus('Mark Interview Passed');
    await app.recruitment.openCandidateProfile(candidateId);
    await expectApplicationStatus(page, 'Interview Passed');

    await app.recruitment.applyStatus('Offer Job');
    await app.recruitment.openCandidateProfile(candidateId);
    await expectApplicationStatus(page, 'Job Offered');

    await app.recruitment.applyStatus('Hire');
    await app.recruitment.openCandidateProfile(candidateId);
    await expectApplicationStatus(page, 'Hired');
  } finally {
    if (candidateId) {
      await app.recruitment.deleteCandidate(data);
    }
    if (vacancyCreated) {
      await app.recruitment.deleteVacancy(data.vacancyName);
    }
    if (managerCreated) {
      await deleteManager(app, data);
    }
  }
});

test('REC-10 | candidate can be rejected', async ({ app, page }) => {
  const data = recruitmentData();
  let managerCreated = false;
  let vacancyCreated = false;
  let candidateId;

  try {
    await createManager(app, data);
    managerCreated = true;
    await app.recruitment.createVacancy(data);
    vacancyCreated = true;
    await app.recruitment.createCandidate({ ...data, vacancyName: data.vacancyName });
    candidateId = await app.recruitment.openCandidateFromList(data);

    await expectApplicationStatus(page, 'Application Initiated');
    await app.recruitment.applyStatus('Reject');

    await app.recruitment.openCandidateProfile(candidateId);
    await expectApplicationStatus(page, 'Rejected');
  } finally {
    if (candidateId) {
      await app.recruitment.deleteCandidate(data);
    }
    if (vacancyCreated) {
      await app.recruitment.deleteVacancy(data.vacancyName);
    }
    if (managerCreated) {
      await deleteManager(app, data);
    }
  }
});

test('REC-11 | cancel on add forms returns to the corresponding list', async ({ app, page }) => {
  await app.recruitment.openAddVacancy();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page).toHaveURL(/\/recruitment\/viewJobVacancy/);

  await app.recruitment.openAddCandidate();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page).toHaveURL(/\/recruitment\/viewCandidates/);
});

test('REC-12 | candidate name filter finds the created candidate', async ({ app, page }) => {
  const data = recruitmentData();

  try {
    await app.recruitment.createCandidate({ ...data, vacancyName: null });
    const row = await app.recruitment.searchCandidates(data.firstName);

    await expect(row).toContainText(data.firstName);
    await expect(row).toContainText(data.lastName);
  } finally {
    await app.recruitment.deleteCandidate(data);
  }
});
