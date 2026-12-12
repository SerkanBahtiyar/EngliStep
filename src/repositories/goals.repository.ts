
import { getDatabase } from "../database/database";
import { syncStudyNotifications } from "../lib/notifications";

export type StudyGoals = {
  dailyReviewTarget: number;
  dailyDurationTarget: number;
  weeklyReviewTarget: number;
  weeklyDurationTarget: number;
  monthlyReviewTarget: number;
  monthlyDurationTarget: number;
};

const DEFAULT_GOALS: StudyGoals = {
  dailyReviewTarget: 20,
  dailyDurationTarget: 600,
  weeklyReviewTarget: 140,
  weeklyDurationTarget: 4200,
  monthlyReviewTarget: 600,
  monthlyDurationTarget: 18000,
};

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function getStudyGoals(): Promise<StudyGoals> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    daily_review_target: number;
    daily_duration_target: number;
    weekly_review_target: number;
    weekly_duration_target: number;
    monthly_review_target: number;
    monthly_duration_target: number;
  }>(
    `
      SELECT
        daily_review_target,
        daily_duration_target,
        weekly_review_target,
        weekly_duration_target,
        monthly_review_target,
        monthly_duration_target
      FROM study_goals
      WHERE period = 'default'
    `
  );

  if (!result) {
    await db.runAsync(
      `
        INSERT INTO study_goals (
          id,
          period,
          daily_review_target,
          daily_duration_target,
          weekly_review_target,
          weekly_duration_target,
          monthly_review_target,
          monthly_duration_target,
          updated_at
        )
        VALUES (?, 'default', ?, ?, ?, ?, ?, ?, ?)
      `,
      generateId(),
      DEFAULT_GOALS.dailyReviewTarget,
      DEFAULT_GOALS.dailyDurationTarget,
      DEFAULT_GOALS.weeklyReviewTarget,
      DEFAULT_GOALS.weeklyDurationTarget,
      DEFAULT_GOALS.monthlyReviewTarget,
      DEFAULT_GOALS.monthlyDurationTarget,
      new Date().toISOString()
    );

    return DEFAULT_GOALS;
  }

  return {
    dailyReviewTarget: result.daily_review_target,
    dailyDurationTarget: result.daily_duration_target,
    weeklyReviewTarget: result.weekly_review_target,
    weeklyDurationTarget: result.weekly_duration_target,
    monthlyReviewTarget: result.monthly_review_target,
    monthlyDurationTarget: result.monthly_duration_target,
  };
}

export async function updateStudyGoals(
  goals: StudyGoals
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `
      INSERT INTO study_goals (
        id,
        period,
        daily_review_target,
        daily_duration_target,
        weekly_review_target,
        weekly_duration_target,
        monthly_review_target,
        monthly_duration_target,
        updated_at
      )
      VALUES (?, 'default', ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(period) DO UPDATE SET
        daily_review_target = excluded.daily_review_target,
        daily_duration_target = excluded.daily_duration_target,
        weekly_review_target = excluded.weekly_review_target,
        weekly_duration_target = excluded.weekly_duration_target,
        monthly_review_target = excluded.monthly_review_target,
        monthly_duration_target = excluded.monthly_duration_target,
        updated_at = excluded.updated_at
    `,
    generateId(),
    goals.dailyReviewTarget,
    goals.dailyDurationTarget,
    goals.weeklyReviewTarget,
    goals.weeklyDurationTarget,
    goals.monthlyReviewTarget,
    goals.monthlyDurationTarget,
    new Date().toISOString()
  );

  await syncStudyNotifications();
}

export type GoalProgress = {
  completed: number;
  target: number;
  percentage: number;
  remaining: number;
};

export type StudyGoalProgress = {
  dailyReviews: GoalProgress;
  dailyDuration: GoalProgress;
  weeklyReviews: GoalProgress;
  weeklyDuration: GoalProgress;
  monthlyReviews: GoalProgress;
  monthlyDuration: GoalProgress;
};

function calculateProgress(
  completed: number,
  target: number
): GoalProgress {
  const safeTarget = Math.max(1, target);
  const safeCompleted = Math.max(0, completed);

  return {
    completed: safeCompleted,
    target: safeTarget,
    percentage: Math.min(
      100,
      Math.round((safeCompleted / safeTarget) * 100)
    ),
    remaining: Math.max(0, safeTarget - safeCompleted),
  };
}

export async function getStudyGoalProgress(): Promise<StudyGoalProgress> {
  const db = await getDatabase();
  const goals = await getStudyGoals();

  const [dailyReviews, weeklyReviews, monthlyReviews] =
    await Promise.all([
      db.getFirstAsync<{ total: number }>(
        `
          SELECT COUNT(*) AS total
          FROM review_records
          WHERE date(reviewed_at, 'localtime') = date('now', 'localtime')
        `
      ),

      db.getFirstAsync<{ total: number }>(
        `
          SELECT COUNT(*) AS total
          FROM review_records
          WHERE date(reviewed_at, 'localtime') >=
            date('now', 'localtime', 'weekday 1', '-7 days')
          AND date(reviewed_at, 'localtime') <=
            date('now', 'localtime')
        `
      ),

      db.getFirstAsync<{ total: number }>(
        `
          SELECT COUNT(*) AS total
          FROM review_records
          WHERE strftime('%Y-%m', reviewed_at, 'localtime') =
                strftime('%Y-%m', 'now', 'localtime')
        `
      ),
    ]);

  const [dailyDuration, weeklyDuration, monthlyDuration] =
    await Promise.all([
      db.getFirstAsync<{ total: number }>(
        `
          SELECT COALESCE(SUM(duration_seconds), 0) AS total
          FROM study_sessions
          WHERE date(created_at, 'localtime') = date('now', 'localtime')
        `
      ),

      db.getFirstAsync<{ total: number }>(
        `
          SELECT COALESCE(SUM(duration_seconds), 0) AS total
          FROM study_sessions
          WHERE date(created_at, 'localtime') >=
            date('now', 'localtime', 'weekday 1', '-7 days')
          AND date(created_at, 'localtime') <=
            date('now', 'localtime')
        `
      ),

      db.getFirstAsync<{ total: number }>(
        `
          SELECT COALESCE(SUM(duration_seconds), 0) AS total
          FROM study_sessions
          WHERE strftime('%Y-%m', created_at, 'localtime') =
                strftime('%Y-%m', 'now', 'localtime')
        `
      ),
    ]);

  return {
    dailyReviews: calculateProgress(
      dailyReviews?.total ?? 0,
      goals.dailyReviewTarget
    ),
    dailyDuration: calculateProgress(
      dailyDuration?.total ?? 0,
      goals.dailyDurationTarget
    ),
    weeklyReviews: calculateProgress(
      weeklyReviews?.total ?? 0,
      goals.weeklyReviewTarget
    ),
    weeklyDuration: calculateProgress(
      weeklyDuration?.total ?? 0,
      goals.weeklyDurationTarget
    ),
    monthlyReviews: calculateProgress(
      monthlyReviews?.total ?? 0,
      goals.monthlyReviewTarget
    ),
    monthlyDuration: calculateProgress(
      monthlyDuration?.total ?? 0,
      goals.monthlyDurationTarget
    ),
  };
}
