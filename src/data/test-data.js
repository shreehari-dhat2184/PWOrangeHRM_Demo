const { randomInt, randomUUID } = require('node:crypto');

function uniqueToken() {
  return randomUUID().replaceAll('-', '').slice(0, 10);
}

function employeeData() {
  const token = uniqueToken();
  return {
    employeeId: String(randomInt(100_000_000, 1_000_000_000)),
    firstName: `QA${token.slice(0, 6)}`,
    lastName: `Run${token.slice(6)}`,
    get fullName() {
      return `${this.firstName} ${this.lastName}`;
    }
  };
}

function nonexistentUsername() {
  return `qa_missing_${uniqueToken()}`;
}

function recruitmentData() {
  const token = uniqueToken();
  const manager = employeeData();
  const firstName = `QAR${token.slice(0, 6)}`;
  const lastName = `Rec${token.slice(6)}`;
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const day = String(tomorrow.getDate()).padStart(2, '0');
  const month = String(tomorrow.getMonth() + 1).padStart(2, '0');

  return {
    vacancyName: `QA_VAC_${token}`,
    firstName,
    lastName,
    get fullName() {
      return `${this.firstName} ${this.lastName}`;
    },
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
    jobTitle: 'QA Engineer',
    manager,
    hiringManager: manager.fullName,
    numberOfPositions: '1',
    interviewTitle: `QA Interview ${token.slice(0, 6)}`,
    interviewDate: `${tomorrow.getFullYear()}-${month}-${day}`,
    interviewTime: '10:30'
  };
}

function nonexistentVacancyName() {
  return `qa_missing_${uniqueToken()}`;
}

module.exports = {
  employeeData,
  nonexistentUsername,
  recruitmentData,
  nonexistentVacancyName
};
