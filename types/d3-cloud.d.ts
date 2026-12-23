declare module "d3-cloud" {
  type Placed<T> = T & { x: number; y: number };
  interface Layout<T> {
    size(v: [number, number]): Layout<T>;
    words(v: T[]): Layout<T>;
    padding(v: number): Layout<T>;
    rotate(v: number): Layout<T>;
    font(v: string): Layout<T>;
    fontWeight(v: number): Layout<T>;
    fontSize(f: (d: T) => number): Layout<T>;
    spiral(v: "archimedean" | "rectangular"): Layout<T>;
    random(f: () => number): Layout<T>;
    on(event: "end", f: (words: Placed<T>[]) => void): Layout<T>;
    start(): Layout<T>;
    stop(): Layout<T>;
  }
  export default function cloud<T extends { text: string }>(): Layout<T>;
}
