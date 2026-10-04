"use client";

import Image from "next/image";
import { useState } from "react";

type BrandMarkProps = {
  name: string;
  logoUrl: string;
};

export function BrandMark({ name, logoUrl }: BrandMarkProps) {
  const [showLogo, setShowLogo] = useState(true);

  if (!showLogo) {
    return <span>{name}</span>;
  }

  return <Image className="brand-logo" src={logoUrl} unoptimized={logoUrl.endsWith(".svg")} alt={name} width={160} height={45} priority onError={() => setShowLogo(false)} />;
}
