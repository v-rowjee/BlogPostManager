
import { AppRoutes } from "@/routes/AppRoutes";
import { Toaster } from "@/components/ui/toast";
import { Analytics } from "@vercel/analytics/react";

function App() {
  return (
    <Toaster>
      <AppRoutes />
      <Analytics />
    </Toaster>
  );
}

export default App;
