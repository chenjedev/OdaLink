"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import SkeletonLoader from "./SkeletonLoader";


export default function AuthGuard({ children }) {
  const router = useRouter();
  const [checked , setChecked] = useState(false);

  useEffect(() =>  {
             supabase.auth.getSession().then(({ data }) => { 
                if (!data.session) router.replace("/login");
               else setChecked(true);
             });
        }, [router]);

    if (!checked) return <SkeletonLoader label="Loading..." size={42} />;
   return children;
}
