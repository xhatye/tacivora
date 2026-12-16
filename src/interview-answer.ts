export const INTERVIEW_ANSWER_LIMIT = 10_000;
const confirmation = 'À confirmer avec le chef de mission.';

/** A null result means the note will not fit; never truncate a draft. */
export function withConfirmation(answer:string):string|null {
  if (answer.includes(confirmation)) return answer;
  const next = answer ? answer + '\n\n' + confirmation : confirmation;
  return next.length <= INTERVIEW_ANSWER_LIMIT ? next : null;
}
