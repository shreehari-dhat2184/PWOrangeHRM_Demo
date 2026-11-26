const { BasePage } = require('./BasePage');

class LeavePage extends BasePage {
  async openLeaveModule() {
    await this.gotoAuthenticated(
      '/web/index.php/leave/viewLeaveList',
      this.page.getByRole('heading', { name: 'Leave', exact: true })
    );
  }

  async openApplyLeave() {
    await this.gotoAuthenticated(
      '/web/index.php/leave/applyLeave',
      this.page.getByRole('heading', { name: 'Apply Leave' })
    );
    await this.page.locator('.oxd-form-loader').waitFor({ state: 'hidden' });
  }

  async openAssignLeave() {
    await this.gotoAuthenticated(
      '/web/index.php/leave/assignLeave',
      this.page.getByRole('heading', { name: 'Assign Leave' })
    );
    await this.page.locator('.oxd-form-loader').waitFor({ state: 'hidden' });
  }

  async selectEmployee(fullName) {
    const employeeInput = this.page.getByRole('textbox', { name: 'Type for hints...' });
    await employeeInput.fill(fullName);
    const suggestion = this.page.getByRole('option').filter({ hasText: fullName });
    await suggestion.waitFor();
    await suggestion.click();
  }
}

module.exports = { LeavePage };
