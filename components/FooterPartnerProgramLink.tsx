"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PartnerDocModal from "@/components/PartnerDocModal";

export function FooterPartnerProgramLink() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-left transition-colors hover:text-[#111111] cursor-pointer"
      >
        Partner Program
      </button>
      <PartnerDocModal
        variant="none"
        open={open}
        onClose={() => setOpen(false)}
        onAgree={() => {
          setOpen(false);
          router.push("/register?type=partner");
        }}
        agreeLabel="I Agree & Proceed to Partner Form"
      />
    </>
  );
}

