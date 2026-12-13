"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { Stepper, type StepperOrientation, type StepperStep } from "@/components/ui/stepper";

const DEPLOY_STEPS: StepperStep[] = [
  { id: "connect", title: "Repository", description: "Link Git source" },
  { id: "configure", title: "Configure", description: "Env & build flags" },
  { id: "verify", title: "Verify", description: "Run smoke checks" },
  { id: "release", title: "Deploy", description: "Promote to edge" },
];

export function StepperPreview() {
  const [orientation, setOrientation] = useState<StepperOrientation>("horizontal");
  const [activeStep, setActiveStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([0]);

  const isLastStep = activeStep === DEPLOY_STEPS.length - 1;
  const allComplete = completedSteps.length === DEPLOY_STEPS.length;

  const handleNext = () => {
    setCompletedSteps((prev) => Array.from(new Set([...prev, activeStep])).sort((a, b) => a - b));
    if (!isLastStep) {
      setActiveStep((prev) => Math.min(DEPLOY_STEPS.length - 1, prev + 1));
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => Math.max(0, prev - 1));
  };

  const handleReset = () => {
    setActiveStep(0);
    setCompletedSteps([]);
  };

  return (
    <div className="flex w-full max-w-xl flex-col gap-5 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {completedSteps.length}/{DEPLOY_STEPS.length} complete
        </span>
        <SegmentedControl
          size="sm"
          sound
          aria-label="Stepper orientation"
          value={orientation}
          onValueChange={(next) => {
            if (next === "horizontal" || next === "vertical") setOrientation(next);
          }}
        >
          <SegmentedControlItem value="horizontal">Horizontal</SegmentedControlItem>
          <SegmentedControlItem value="vertical">Vertical</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <Stepper
        sound
        aria-label="Deployment workflow"
        orientation={orientation}
        steps={DEPLOY_STEPS}
        activeStep={activeStep}
        completedSteps={completedSteps}
        onStepChange={setActiveStep}
        onCompletedStepsChange={setCompletedSteps}
      />

      <div className="flex items-center justify-between gap-2 border-t border-border pt-3.5">
        <Button
          size="sm"
          variant="outline"
          disabled={activeStep === 0}
          onClick={handleBack}
        >
          Back
        </Button>

        <div className="flex items-center gap-2">
          {allComplete ? (
            <Button size="sm" variant="outline" onClick={handleReset}>
              Reset
            </Button>
          ) : null}
          <Button size="sm" onClick={handleNext} disabled={allComplete}>
            {allComplete ? "Done" : isLastStep ? "Complete" : "Continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}
