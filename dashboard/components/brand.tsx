import Image from "next/image";

export function Brand() {
  return (
    <a className="brand" href="#home" aria-label="BhramGuard home">
      <span className="brand-symbol" aria-hidden="true">
        <Image
          src="/brand/bhramguard-logo-v1.png"
          width={80}
          height={80}
          alt=""
        />
      </span>
      <span>
        BhramGuard<span className="brand-period">.</span>
      </span>
    </a>
  );
}
