import { Loader2 } from "lucide-react";

interface LoaderProps {
  message?: string;
}

export default function Loader({ message = "Loading..." }: LoaderProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="text-center">
        <Loader2 className="h-12 w-12 text-white animate-spin mx-auto" />
        <p className="mt-4 text-white">{message}</p>
      </div>
    </div>
  );
}
