import Image from "next/image";

type AvatarProps = { name: string | null; email: string; imageUrl: string | null; size?: number };

export function Avatar({ name, email, imageUrl, size = 40 }: AvatarProps) {
  if (imageUrl) {
    return (
      <Image
        src={imageUrl}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full border border-line object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-cobalt font-display font-semibold text-white"
      style={{ width: size, height: size }}
    >
      {(name ?? email).charAt(0).toUpperCase()}
    </span>
  );
}
