/** Course and lesson IDs hold only letters, digits, hyphens and one slash, so they need no escape. */
export const courseLink = (courseId: string) => `/course?id=${courseId}`;

export const lessonLink = (courseId: string, lessonId: string) =>
  `/learn?course=${courseId}&lesson=${lessonId}`;
