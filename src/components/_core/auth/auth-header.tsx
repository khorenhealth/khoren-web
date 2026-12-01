import Image from "next/image";
import Link from "next/link";

export function AuthHeader() {
  return (
    <header className="relative z-50 h-(--auth-header-height) shrink-0">
      <div className="app-width flex h-full items-center justify-between">
        <Link href="/" className="shrink-0">
          <Image
            src="/images/svgs/khoren-logo.svg"
            alt="Khoren"
            width={135}
            height={48}
            className="h-10 w-auto sm:h-12"
            priority
          />
        </Link>
      </div>
    </header>
  );
}
