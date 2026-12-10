export { checkResult } from './client';
export type { CheckResultParams, CheckResultResponse, CheckResultSuccess, CheckResultError } from './client';
export {
  calculateGrade,
  resultHasScores,
  richerTermIndex,
  getGradeColor,
  formatStudentName,
  formatCommentAttribution,
} from './utils';
export type {
  ResultData,
  GradeDTO,
  ResultSummaryDTO,
  CommentAuthorDTO,
  ResultsErrorResponse,
  SelectOption,
} from './types';
