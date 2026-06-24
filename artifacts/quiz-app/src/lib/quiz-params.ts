export type QuizParams = {
  categoryId: string;
  chapterId?: string;
  count: number;
};

let params: QuizParams | null = null;

export const setQuizParams = (p: QuizParams) => {
  params = p;
};

export const getQuizParams = (): QuizParams | null => {
  return params;
};

export const clearQuizParams = () => {
  params = null;
};
