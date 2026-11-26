const { username, password } = require('../config/env');

class BasePage {
  constructor(page) {
    this.page = page;
  }

  async openModule(name, routeSegment) {
    if (!this.page.url().includes('/web/index.php/dashboard/index')) {
      await this.gotoAuthenticated(
        '/web/index.php/dashboard/index',
        this.page.getByRole('heading', { name: 'Dashboard' })
      );
    }

    await this.page.getByRole('link', { name, exact: true }).click();
    await this.page.waitForURL(
      (url) => url.pathname.startsWith(`/web/index.php/${routeSegment}/`),
      { waitUntil: 'domcontentloaded' }
    );
  }

  // Public demo sessions expire during long serial runs. Navigate to a page,
  // and if authentication redirects us to Login, sign in and retry once.
  async gotoAuthenticated(route, readyLocator) {
    await this.page.goto(route, { waitUntil: 'commit' });
    if (await this.waitForLogin(readyLocator)) {
      await this.relogin();
      await this.page.goto(route, { waitUntil: 'commit' });
      await readyLocator.waitFor();
    }
  }

  async waitForLogin(readyLocator) {
    const loginButton = this.page.getByRole('button', { name: 'Login', exact: true });
    await readyLocator.or(loginButton).waitFor();
    return loginButton.isVisible();
  }

  async relogin() {
    await this.page.getByRole('textbox', { name: 'Username' }).fill(username);
    await this.page.getByRole('textbox', { name: 'Password' }).fill(password);
    await this.page.getByRole('button', { name: 'Login', exact: true }).click();
    await this.page.waitForURL(/\/web\/index\.php\/dashboard\/index/, { waitUntil: 'commit' });
    await this.page.getByRole('heading', { name: 'Dashboard' }).waitFor();
  }
}

module.exports = { BasePage };
