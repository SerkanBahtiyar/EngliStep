
import { getDatabase } from "../database/database";

export const DAILY_WORD_GOAL = 20;

export type LearningStatistics = {
  totalWords: number;
  learningWords: number;
  reviewingWords: number;
  masteredWords: number;
  totalReviews: number;
  todayReviews: number;
};

export type DailyStudyProgress = {
  completed: number;
  goal: number;
  percentage: number;
  remaining: number;
};

export type StudyStreak = {
  currentStreak: number;
  longestStreak: number;
  studiedToday: boolean;
  lastStudyDate: string | null;
};

export type DailyReviewData = {
  date: string;
  label: string;
  reviews: number;
};

export type WeeklyReviewData = {
  weekStart: string;
  label: string;
  reviews: number;
};

export type MonthlyStudySummary = {
  totalReviews: number;
  studiedDays: number;
  successfulReviews: number;
  successRate: number;
  averageReviewsPerDay: number;
};

export type ReviewPerformance = {
  successfulReviews: number;
  unsuccessfulReviews: number;
  successRate: number;
};

export type StudyCalendarDay = {
  date: string;
  label: string;
  reviews: number;
  durationSeconds: number;
  studied: boolean;
};

function dateToNumber(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}

function numberToDate(value: number): string {
  return new Date(value * 86400000).toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  return numberToDate(dateToNumber(date) + days);
}

function getMonday(date: string): string {
  const day = new Date(`${date}T12:00:00`).getDay();
  const difference = day === 0 ? -6 : 1 - day;

  return addDays(date, difference);
}

function formatDayLabel(date: string): string {
  const [, month, day] = date.split("-");
  return `${day}.${month}`;
}

async function getToday(): Promise<string> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{ today: string }>(`
    SELECT date('now', 'localtime') AS today
  `);

  return result?.today ?? new Date().toISOString().slice(0, 10);
}

export async function getLearningStatistics(): Promise<LearningStatistics> {
  const db = await getDatabase();

  const vocabularyStats = await db.getFirstAsync<{
    total: number;
    learning: number;
    reviewing: number;
    mastered: number;
  }>(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'learning' THEN 1 ELSE 0 END), 0) AS learning,
      COALESCE(SUM(CASE WHEN status = 'reviewing' THEN 1 ELSE 0 END), 0) AS reviewing,
      COALESCE(SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END), 0) AS mastered
    FROM vocabulary
  `);

  const reviewStats = await db.getFirstAsync<{
    total: number;
    today: number;
  }>(`
    SELECT
      COUNT(*) AS total,
      COALESCE(
        SUM(
          CASE
            WHEN date(reviewed_at, 'localtime') = date('now', 'localtime')
            THEN 1
            ELSE 0
          END
        ),
        0
      ) AS today
    FROM review_records
  `);

  return {
    totalWords: vocabularyStats?.total ?? 0,
    learningWords: vocabularyStats?.learning ?? 0,
    reviewingWords: vocabularyStats?.reviewing ?? 0,
    masteredWords: vocabularyStats?.mastered ?? 0,
    totalReviews: reviewStats?.total ?? 0,
    todayReviews: reviewStats?.today ?? 0,
  };
}

export async function getDailyStudyProgress(): Promise<DailyStudyProgress> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{ completed: number }>(`
    SELECT COUNT(*) AS completed
    FROM review_records
    WHERE date(reviewed_at, 'localtime') = date('now', 'localtime')
  `);

  const completed = result?.completed ?? 0;

  return {
    completed,
    goal: DAILY_WORD_GOAL,
    percentage: Math.min(
      Math.round((completed / DAILY_WORD_GOAL) * 100),
      100
    ),
    remaining: Math.max(DAILY_WORD_GOAL - completed, 0),
  };
}

export async function getStudyStreak(): Promise<StudyStreak> {
  const db = await getDatabase();
  const today = await getToday();

  const rows = await db.getAllAsync<{ study_date: string }>(`
    SELECT DISTINCT date(reviewed_at, 'localtime') AS study_date
    FROM review_records
    ORDER BY study_date DESC
  `);

  const dates = rows.map((row) => row.study_date);

  if (dates.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      studiedToday: false,
      lastStudyDate: null,
    };
  }

  const todayNumber = dateToNumber(today);
  const latestStudyNumber = dateToNumber(dates[0]);
  const studiedToday = dates[0] === today;

  let currentStreak = 0;

  if (
    todayNumber - latestStudyNumber === 0 ||
    todayNumber - latestStudyNumber === 1
  ) {
    currentStreak = 1;

    for (let i = 1; i < dates.length; i++) {
      const previousDate = dateToNumber(dates[i - 1]);
      const currentDate = dateToNumber(dates[i]);

      if (previousDate - currentDate === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  let longestStreak = 1;
  let temporaryStreak = 1;

  for (let i = 1; i < dates.length; i++) {
    const previousDate = dateToNumber(dates[i - 1]);
    const currentDate = dateToNumber(dates[i]);

    if (previousDate - currentDate === 1) {
      temporaryStreak++;
      longestStreak = Math.max(longestStreak, temporaryStreak);
    } else {
      temporaryStreak = 1;
    }
  }

  return {
    currentStreak,
    longestStreak,
    studiedToday,
    lastStudyDate: dates[0],
  };
}

export async function getDailyReviewHistory(): Promise<DailyReviewData[]> {
  const db = await getDatabase();
  const today = await getToday();
  const startDate = addDays(today, -6);

  const rows = await db.getAllAsync<{
    study_date: string;
    reviews: number;
  }>(
    `
      SELECT
        date(reviewed_at, 'localtime') AS study_date,
        COUNT(*) AS reviews
      FROM review_records
      WHERE date(reviewed_at, 'localtime') BETWEEN ? AND ?
      GROUP BY date(reviewed_at, 'localtime')
      ORDER BY study_date ASC
    `,
    startDate,
    today
  );

  const reviewMap = new Map(
    rows.map((row) => [row.study_date, row.reviews])
  );

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(startDate, index);

    return {
      date,
      label: formatDayLabel(date),
      reviews: reviewMap.get(date) ?? 0,
    };
  });
}

export async function getWeeklyReviewHistory(): Promise<WeeklyReviewData[]> {
  const db = await getDatabase();
  const today = await getToday();

  const currentWeekStart = getMonday(today);
  const firstWeekStart = addDays(currentWeekStart, -21);
  const endDate = addDays(currentWeekStart, 6);

  const rows = await db.getAllAsync<{
    study_date: string;
    reviews: number;
  }>(
    `
      SELECT
        date(reviewed_at, 'localtime') AS study_date,
        COUNT(*) AS reviews
      FROM review_records
      WHERE date(reviewed_at, 'localtime') BETWEEN ? AND ?
      GROUP BY date(reviewed_at, 'localtime')
    `,
    firstWeekStart,
    endDate
  );

  const reviewMap = new Map(
    rows.map((row) => [row.study_date, row.reviews])
  );

  return Array.from({ length: 4 }, (_, index) => {
    const weekStart = addDays(firstWeekStart, index * 7);

    let reviews = 0;

    for (let day = 0; day < 7; day++) {
      const date = addDays(weekStart, day);
      reviews += reviewMap.get(date) ?? 0;
    }

    return {
      weekStart,
      label: `${index + 1}. hafta`,
      reviews,
    };
  });
}

export async function getMonthlyStudySummary(): Promise<MonthlyStudySummary> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    totalReviews: number;
    studiedDays: number;
    successfulReviews: number;
  }>(`
    SELECT
      COUNT(*) AS totalReviews,
      COUNT(DISTINCT date(reviewed_at, 'localtime')) AS studiedDays,
      COALESCE(
        SUM(CASE WHEN quality >= 3 THEN 1 ELSE 0 END),
        0
      ) AS successfulReviews
    FROM review_records
    WHERE strftime('%Y-%m', reviewed_at, 'localtime') =
          strftime('%Y-%m', 'now', 'localtime')
  `);

  const totalReviews = result?.totalReviews ?? 0;
  const studiedDays = result?.studiedDays ?? 0;
  const successfulReviews = result?.successfulReviews ?? 0;

  return {
    totalReviews,
    studiedDays,
    successfulReviews,
    successRate:
      totalReviews > 0
        ? Math.round((successfulReviews / totalReviews) * 100)
        : 0,
    averageReviewsPerDay:
      studiedDays > 0
        ? Math.round(totalReviews / studiedDays)
        : 0,
  };
}

export async function getReviewPerformance(): Promise<ReviewPerformance> {
  const db = await getDatabase();

  const result = await db.getFirstAsync<{
    successful: number;
    unsuccessful: number;
    total: number;
  }>(`
    SELECT
      COALESCE(SUM(CASE WHEN quality >= 3 THEN 1 ELSE 0 END), 0) AS successful,
      COALESCE(SUM(CASE WHEN quality < 3 THEN 1 ELSE 0 END), 0) AS unsuccessful,
      COUNT(*) AS total
    FROM review_records
  `);

  const successfulReviews = result?.successful ?? 0;
  const unsuccessfulReviews = result?.unsuccessful ?? 0;
  const total = result?.total ?? 0;

  return {
    successfulReviews,
    unsuccessfulReviews,
    successRate:
      total > 0 ? Math.round((successfulReviews / total) * 100) : 0,
  };
}

export async function getStudyCalendarHistory(): Promise<StudyCalendarDay[]> {
  const db = await getDatabase();

  const today = await getToday();
  const startDate = addDays(today, -29);

  const [reviewRows, sessionRows] = await Promise.all([
    db.getAllAsync<{
      study_date: string;
      reviews: number;
    }>(
      `
        SELECT
          date(reviewed_at, 'localtime') AS study_date,
          COUNT(*) AS reviews
        FROM review_records
        WHERE date(reviewed_at, 'localtime') BETWEEN ? AND ?
        GROUP BY date(reviewed_at, 'localtime')
      `,
      startDate,
      today
    ),

    db.getAllAsync<{
      study_date: string;
      duration: number;
    }>(
      `
        SELECT
          date(created_at, 'localtime') AS study_date,
          COALESCE(SUM(duration_seconds), 0) AS duration
        FROM study_sessions
        WHERE date(created_at, 'localtime') BETWEEN ? AND ?
        GROUP BY date(created_at, 'localtime')
      `,
      startDate,
      today
    ),
  ]);

  const reviewMap = new Map(
    reviewRows.map((row) => [row.study_date, row.reviews])
  );

  const durationMap = new Map(
    sessionRows.map((row) => [row.study_date, row.duration])
  );

  return Array.from({ length: 30 }, (_, index) => {
    const date = addDays(startDate, index);
    const reviews = reviewMap.get(date) ?? 0;
    const durationSeconds = durationMap.get(date) ?? 0;

    return {
      date,
      label: formatDayLabel(date),
      reviews,
      durationSeconds,
      studied: reviews > 0 || durationSeconds > 0,
    };
  });
}
