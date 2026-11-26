const { BasePage } = require('./BasePage');

const routes = {
  candidates: '/web/index.php/recruitment/viewCandidates',
  vacancies: '/web/index.php/recruitment/viewJobVacancy',
  addCandidate: '/web/index.php/recruitment/addCandidate',
  addVacancy: '/web/index.php/recruitment/addJobVacancy'
};

function exactText(value) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}$`);
}

class RecruitmentPage extends BasePage {
  async openCandidates() {
    await this.gotoModule(routes.candidates, 'Candidates');
  }

  async openVacancies() {
    await this.gotoModule(routes.vacancies, 'Vacancies');
  }

  async openAddCandidate() {
    await this.gotoModule(routes.addCandidate, 'Add Candidate');
  }

  async openAddVacancy() {
    await this.gotoModule(routes.addVacancy, 'Add Vacancy');
  }

  async openCandidateProfile(candidateId) {
    const route = `${routes.addCandidate}/${candidateId}`;
    const ready = this.page.getByRole('heading', { name: 'Application Stage' });
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await this.gotoAuthenticated(route, ready);
        return;
      } catch (error) {
        if (attempt === 2) {
          throw error;
        }
        // Saving a stage change can trigger a late redirect that aborts the next navigation.
        await this.page.waitForTimeout(1_500);
      }
    }
  }

  async switchTab(name) {
    await this.page.getByRole('link', { name, exact: true }).click();
    const route = name === 'Candidates' ? routes.candidates : routes.vacancies;
    await this.page.waitForURL((url) => url.pathname === route);
    await this.page.getByRole('heading', { name, exact: true }).waitFor();
  }

  async searchCandidates(term) {
    await this.openCandidates();
    const nameInput = this.page.getByPlaceholder('Type for hints...');
    await nameInput.pressSequentially(term, { delay: 120 });
    const suggestion = this.page.getByRole('option').filter({ hasText: term }).first();
    await suggestion.waitFor();
    await suggestion.click();
    await this.page.getByRole('button', { name: 'Search', exact: true }).click();
    return this.candidateRow(term);
  }

  async searchVacancies(name) {
    await this.openVacancies();
    await this.group('Vacancy').locator('.oxd-select-text').click();
    const option = this.page.locator('.oxd-select-option').filter({ hasText: exactText(name) });
    const found = await option.waitFor({ timeout: 5_000 }).then(() => true).catch(() => false);
    if (found) {
      await option.click();
    } else {
      await this.page.keyboard.press('Escape');
      // Inactive vacancies are omitted from the Vacancy dropdown in this demo.
      await this.selectOption('Status', 'Closed');
    }
    await this.page.getByRole('button', { name: 'Search', exact: true }).click();
    return this.vacancyRow(name);
  }

  async createVacancy(data) {
    await this.openAddVacancy();
    await this.field('Vacancy Name').fill(data.vacancyName);
    await this.selectOption('Job Title', data.jobTitle);
    await this.field('Number of Positions').fill(String(data.numberOfPositions || 1));

    const manager = this.group('Hiring Manager').locator('input');
    await manager.pressSequentially(data.hiringManager, { delay: 40 });
    const managerOption = this.page.getByRole('option').filter({ hasText: data.hiringManager }).first();
    await managerOption.waitFor();
    await managerOption.click();

    await this.save();
    await this.waitForSaveConfirmation();
  }

  async openVacancyForEdit(vacancyName) {
    const row = await this.searchVacancies(vacancyName);
    await row.locator('button').filter({ has: this.page.locator('.bi-pencil-fill') }).click();
    await this.page.getByRole('heading', { name: 'Edit Vacancy' }).waitFor();
    await this.page.waitForFunction(() => {
      const groups = Array.from(document.querySelectorAll('.oxd-input-group'));
      return groups.some((group) =>
        group.querySelector('label')?.textContent?.trim() === 'Vacancy Name' &&
        Boolean(group.querySelector('input')?.value)
      );
    }, null, { timeout: 20_000 });
  }

  async setVacancyStatus(active) {
    const statusField = this.page
      .locator('.oxd-grid-item')
      .filter({ has: this.page.locator('p:text-is("Active")') })
      .filter({ has: this.page.locator('.oxd-switch-wrapper') })
      .last();
    const checkbox = statusField.locator('input[type="checkbox"]');
    if ((await checkbox.isChecked()) !== active) {
      // The visible switch can be overlapped by the navigation panel.
      await statusField.locator('.oxd-switch-input').click({ force: true });
    }
    await this.save();
    await this.page.getByText('Successfully Saved').waitFor();
  }

  async deleteVacancy(vacancyName) {
    const row = await this.searchVacancies(vacancyName);
    if (await row.count() === 0) {
      return;
    }
    if (!(await row.innerText()).includes(vacancyName)) {
      throw new Error(`Refusing to delete vacancy: ${vacancyName} does not match the searched row.`);
    }
    await row.locator('button').filter({ has: this.page.locator('.bi-trash') }).click();
    await this.confirmDelete();
    await row.waitFor({ state: 'detached' });
  }

  async createCandidate(data) {
    await this.openAddCandidate();
    await this.page.locator('input[name="firstName"]').fill(data.firstName);
    await this.page.locator('input[name="lastName"]').fill(data.lastName);
    await this.field('Email').fill(data.email);
    if (data.vacancyName) {
      await this.selectOption('Vacancy', data.vacancyName);
    }
    await this.save();
    await this.waitForSaveConfirmation();
  }

  async openCandidateFromList(data) {
    const row = await this.searchCandidates(data.firstName);
    await row.locator('button').filter({ has: this.page.locator('.bi-eye-fill') }).click();
    await this.page.getByRole('heading', { name: 'Application Stage' }).waitFor();
    const match = this.page.url().match(/\/addCandidate\/(\d+)/);
    if (!match) {
      throw new Error(`Could not read candidate id from ${this.page.url()}`);
    }
    return match[1];
  }

  async deleteCandidate(data) {
    const row = await this.searchCandidates(data.firstName);
    if (await row.count() === 0) {
      return;
    }
    const text = await row.innerText();
    if (!text.includes(data.firstName) || !text.includes(data.lastName)) {
      throw new Error(
        `Refusing to delete candidate ${data.firstName} ${data.lastName}: the row does not match this test's data.`
      );
    }
    await row.locator('button').filter({ has: this.page.locator('.bi-trash') }).click();
    await this.confirmDelete();
    await row.waitFor({ state: 'detached' });
  }

  async applyStatus(action) {
    await this.page.getByRole('button', { name: action, exact: true }).click();
    await this.page.waitForFunction(() => {
      const groups = Array.from(document.querySelectorAll('.oxd-input-group'));
      return groups.some((group) =>
        group.querySelector('label')?.textContent?.trim() === 'Candidate' &&
        Boolean(group.querySelector('input')?.value)
      );
    }, null, { timeout: 20_000 });
    await this.save();
    await this.page.getByText('Successfully Updated').waitFor();
    await this.page.waitForTimeout(1_500);
  }

  async scheduleInterview(data) {
    await this.page.getByRole('button', { name: 'Schedule Interview', exact: true }).click();
    await this.field('Interview Title').fill(data.interviewTitle);
    await this.field('Interviewer').pressSequentially(data.hiringManager, { delay: 40 });
    const interviewer = this.page.getByRole('option').filter({ hasText: data.hiringManager }).first();
    await interviewer.waitFor();
    await interviewer.click();
    await this.field('Date').fill(data.interviewDate);
    await this.field('Time').fill(data.interviewTime);
    await this.save();
    await this.page.getByText('Successfully Updated').waitFor();
    await this.page.waitForTimeout(1_500);
  }

  async gotoModule(route, heading) {
    await this.gotoAuthenticated(route, this.page.getByRole('heading', { name: heading }));
  }

  async waitForSaveConfirmation() {
    await this.page.getByText('Successfully Saved').waitFor({ timeout: 10_000 }).catch(async () => {
      await this.page.waitForURL(
        (url) => /\/(addJobVacancy|addCandidate)\/\d+/.test(url.pathname),
        { timeout: 10_000 }
      ).catch(() => {});
    });
  }

  group(label) {
    return this.page
      .locator('.oxd-input-group')
      .filter({ has: this.page.locator(`label:text-is("${label}")`) });
  }

  field(label) {
    return this.group(label).locator('input');
  }

  async selectOption(label, value) {
    await this.group(label).locator('.oxd-select-text').click();
    const option = this.page.locator('.oxd-select-option').filter({ hasText: exactText(value) });
    await option.waitFor();
    await option.click();
  }

  async save() {
    await this.page.getByRole('button', { name: 'Save', exact: true }).click();
  }

  async confirmDelete() {
    const confirm = this.page.getByRole('button', { name: 'Yes, Delete' });
    await confirm.waitFor();
    await confirm.click();
  }

  candidateRow(term) {
    return this.page.getByRole('row').filter({ hasText: term });
  }

  vacancyRow(term) {
    return this.page.getByRole('row').filter({ hasText: term });
  }
}

module.exports = { RecruitmentPage };
