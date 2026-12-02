export type TaxiMathCategory = 'fare' | 'change' | 'speed' | 'ratio' | 'tip' | 'algebra';
export type TaxiPhase = 'pickup' | 'midRide' | 'dropOff';
export interface TaxiQuestion {
  readonly id: string;
  readonly level: 1 | 2 | 3 | 4 | 5;
  readonly category: TaxiMathCategory;
  readonly prompt: string;
  readonly answer: number;
  readonly unit: string;
  readonly hints: readonly string[];
  readonly explanation: string;
}
export interface TaxiChallenge { readonly phase: TaxiPhase; readonly question: TaxiQuestion }
export interface QuestionOptions { level: 1 | 2 | 3 | 4 | 5; seed?: string | number; category?: TaxiMathCategory }
export interface QuestionSetOptions { level: 1 | 2 | 3 | 4 | 5; seed?: string | number; count?: number; categories?: readonly TaxiMathCategory[] }
export interface ChallengeOptions { level: 1 | 2 | 3 | 4 | 5; seed?: string | number }
export interface AnswerScore { readonly correct: boolean; readonly score: number; readonly maxScore: 100; readonly feedback: string }
export function calculateFare(distance: number, rate: number, baseFare?: number): number;
export function makeChange(total: number, paid: number, denominations?: readonly number[]): Readonly<{ amount: number; cents: number; breakdown: Readonly<Record<number, number>> }>;
export function calculateDistance(speed: number, time: number): number;
export function calculateSpeed(distance: number, time: number): number;
export function calculateTravelTime(distance: number, speed: number): number;
export function simplifyRatio(first: number, second: number): readonly [number, number];
export function ratioShare(total: number, parts: readonly number[], selectedPart?: number): number;
export function calculateTip(amount: number, percent: number): number;
export function solveLinearEquation(a: number, b: number, c: number): number;
export function generateQuestion(options: QuestionOptions): TaxiQuestion;
export function generateQuestionSet(options: QuestionSetOptions): readonly TaxiQuestion[];
export function createTaxiChallenge(phase: TaxiPhase, options: ChallengeOptions): TaxiChallenge;
export function createPickupChallenge(options: ChallengeOptions): TaxiChallenge;
export function createMidRideChallenge(options: ChallengeOptions): TaxiChallenge;
export function createDropOffChallenge(options: ChallengeOptions): TaxiChallenge;
export function scoreAnswer(question: TaxiQuestion, response: number | string, options?: { attempts?: number; hintsUsed?: number }): AnswerScore;
export const TAXI_MATH_CATEGORIES: readonly TaxiMathCategory[];
export const TAXI_MATH_PHASES: readonly TaxiPhase[];
