"use client";

import { useRouter } from "next/navigation";
import { RencanaForm } from "@/components/rencana-form";
import { useToast } from "@/components/toast";
import type { Course, Task } from "@/lib/types";

export function RencanaBaru({ courses, tasks }: { courses: Course[]; tasks: Task[] }) {
  const router = useRouter();
  const toast = useToast();
  return (
    <RencanaForm
      courses={courses}
      tasks={tasks}
      onSaved={() => {
        toast("Rencana tersimpan. Yuk cari temennya!", "sukses");
        router.push("/cari");
        router.refresh();
      }}
    />
  );
}
