export type Failure = 'EMAIL_IN_USE' | 'INVALID_CREDENTIALS' | 'INVALID_SESSION'
  | 'TASK_NOT_FOUND' | 'ASSIGNEE_NOT_FOUND' | 'FORBIDDEN' | 'PAST_DUE_DATE';

export class DomainError extends Error {
  constructor(readonly code: Failure) {
    super(code);
  }
}
