import Image from "next/image";

export default function BallMark({ size = 40 }: { size?: number }) {
  return (
    <Image
      alt={"volleyball"}
      src={"/icons/logo.webp"}
      height={500}
      width={500}
      className="size-10"
    />
  );
}
