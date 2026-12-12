
import type { WordStatus } from "../types/vocabulary";

export type ReviewQuality = 0 | 1 | 2 | 3 | 4 | 5;

export type SpacedRepetitionResult = {
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  nextReviewAt: string;
  lastReviewAt: string;
  learningStartedAt: string | null;
  status: WordStatus;
};

type SpacedRepetitionInput = {
  quality: ReviewQuality;
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  learningStartedAt: string | null;
};

const REVIEW_INTERVALS = [1, 2, 4, 7, 7];
const LEARNING_PERIOD_DAYS = 21;
const REQUIRED_SUCCESSFUL_REVIEWS = 6;

export function calculateNextReview({
  quality,
  intervalDays,
  easeFactor,
  repetitionCount,
  learningStartedAt,
}: SpacedRepetitionInput): SpacedRepetitionResult {
  const now = new Date();
  const nowISOString = now.toISOString();

  let newInterval = intervalDays;
  let newEaseFactor = easeFactor;
  let newRepetitionCount = repetitionCount;
  let newLearningStartedAt = learningStartedAt;

  if (quality < 3) {
    newRepetitionCount = 0;
    newInterval = 1;
    newLearningStartedAt = null;
  } else {
    newRepetitionCount += 1;

    if (!newLearningStartedAt) {
      newLearningStartedAt = nowISOString;
    }

    if (newRepetitionCount <= REVIEW_INTERVALS.length) {
      newInterval = REVIEW_INTERVALS[newRepetitionCount - 1];
    } else {
      newInterval = 7;
    }
  }

  const qualityDifference = 5 - quality;

  newEaseFactor =
    easeFactor +
    (0.1 -
      qualityDifference *
        (0.08 + qualityDifference * 0.02));

  newEaseFactor = Math.max(1.3, newEaseFactor);

  let status: WordStatus = "learning";

  if (quality >= 3 && newLearningStartedAt) {
    const startedAt = new Date(newLearningStartedAt);

    const learningEndDate = new Date(startedAt);
    learningEndDate.setDate(
      learningEndDate.getDate() + LEARNING_PERIOD_DAYS
    );

    const elapsedDays =
      (now.getTime() - startedAt.getTime()) /
      (1000 * 60 * 60 * 24);

    const learningPeriodCompleted =
      elapsedDays >= LEARNING_PERIOD_DAYS;

    if (
      newRepetitionCount >= REQUIRED_SUCCESSFUL_REVIEWS &&
      learningPeriodCompleted
    ) {
      status = "mastered";
    } else {
      status = "reviewing";

      if (
        newRepetitionCount >= REQUIRED_SUCCESSFUL_REVIEWS &&
        !learningPeriodCompleted
      ) {
        const remainingMilliseconds =
          learningEndDate.getTime() - now.getTime();

        newInterval = Math.max(
          1,
          Math.ceil(
            remainingMilliseconds / (1000 * 60 * 60 * 24)
          )
        );
      }
    }
  }

  const nextReview = new Date(now);
  nextReview.setDate(nextReview.getDate() + newInterval);

  return {
    intervalDays: newInterval,
    easeFactor: Number(newEaseFactor.toFixed(2)),
    repetitionCount: newRepetitionCount,
    nextReviewAt: nextReview.toISOString(),
    lastReviewAt: nowISOString,
    learningStartedAt: newLearningStartedAt,
    status,
  };
}
