// OpenMoji icon of a food or meal, in a tinted disc. Falls back to the initial.

import { memo } from "react";

type Props = { image: string; name: string; color: string; size?: number };

export const FoodIcon = memo(function FoodIcon({
  image,
  name,
  color,
  size = 32,
}: Props) {
  return (
    <span
      className="food-icon"
      style={{
        width: size,
        height: size,
        background: `color-mix(in srgb, ${color} 14%, white)`,
      }}
    >
      {image ? (
        <img
          src={image}
          alt=""
          width={size * 0.78}
          height={size * 0.78}
          draggable={false}
        />
      ) : (
        <span style={{ color, fontSize: size * 0.45 }}>
          {name.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
});
