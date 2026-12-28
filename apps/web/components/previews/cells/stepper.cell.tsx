"use client";

import { useState } from "react";
import { Stepper } from "@/components/ui/stepper";

export function StepperCell() {
  const [active, setActive] = useState(1);
  return (
    <Stepper
      sound
      aria-label="Checkout"
      activeStep={active}
      onStepChange={setActive}
      completedSteps={Array.from({ length: active }, (_, index) => index)}
      steps={[
        { id: "cart", title: "Cart" },
        { id: "address", title: "Address" },
        { id: "pay", title: "Pay" },
      ]}
    />
  );
}
