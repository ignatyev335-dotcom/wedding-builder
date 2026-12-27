import styles from "./ornaments.module.css";

// Left to right: [Blender fold, rotation about the pin in degrees].
const layouts: [number, number][][] = [
  [],
  [[3, 0]],
  [[2, 12], [4, -12]],
  [[2, 24], [3, 0], [4, -23]],
  [[1, 36], [2, 12], [4, -12], [5, -36]],
  [[1, 56], [2, 33], [3, 7], [4, -17], [5, -46]],
  [[1, 57], [2, 35], [6, 14], [3, -6], [4, -26], [5, -47]],
  [[1, 58], [2, 39], [6, 21], [3, 5], [7, -12], [4, -30], [5, -48]],
  [[1, 59], [2, 43], [6, 27], [3, 11], [7, -4], [4, -19], [8, -35], [5, -50]],
];

export function SilkFan({ colors }: { colors: string[] }) {
  const folds = layouts[Math.min(colors.length, 8)];
  if (!folds.length) return null;

  return (
    <div className={styles.fan} data-count={folds.length} role="img"
      aria-label={`Палитра нарядов: ${colors.slice(0, folds.length).join(", ")}`}>
      <div className={styles.layers}>
        {folds.map(([id, angle], index) => {
          const image = `url(/invitations/scarf/silk-${id}.webp)`;
          return (
            <span
              key={id}
              className={styles.fold}
              style={{
                transform: `rotate(${angle}deg)`,
                zIndex: Math.min(index, folds.length - index - 1),
              }}
            >
              <span
                className={styles.fabric}
                style={{
                  backgroundColor: colors[index],
                  backgroundImage: image,
                  maskImage: image,
                  WebkitMaskImage: image,
                }}
              />
            </span>
          );
        })}
      </div>
    </div>
  );
}

// Relative counter only, aspect-ratio 1024 / 304. Keep the title outside.
export function Beads() {
  return <span aria-hidden="true" className={styles.beads} />;
}
