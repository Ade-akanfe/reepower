import React, { useRef, useEffect } from "react";

interface PinInputProps {
    length?: number;
    value: string;
    onChange: (value: string) => void;
    onComplete?: (value: string) => void;
    inputType?: "text" | "password";
}

export default function PinInput({ length = 6, value, onChange, onComplete, inputType = "text" }: PinInputProps) {
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        if (value.length === length && onComplete) {
            onComplete(value);
        }
    }, [value, length, onComplete]);

    const handleChange = (index: number, char: string) => {
        if (!/^\d*$/.test(char)) return; // Only allow digits

        const newValue = value.split("");
        newValue[index] = char;
        const newPin = newValue.join("");

        // Ensure we don't exceed length (though array mapping handles UI)
        if (newPin.length <= length) {
            onChange(newPin);
        }

        // Auto-focus next input
        if (char && index < length - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace") {
            if (!value[index] && index > 0) {
                // If current input is empty, move back and delete previous
                inputRefs.current[index - 1]?.focus();
                const newValue = value.split("");
                newValue[index - 1] = ""; // Clear previous
                onChange(newValue.join(""));
            } else {
                // Just clear current
                const newValue = value.split("");
                newValue[index] = "";
                onChange(newValue.join(""));
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").slice(0, length).replace(/\D/g, "");
        if (pastedData) {
            onChange(pastedData);
            inputRefs.current[Math.min(pastedData.length, length - 1)]?.focus();
        }
    };

    return (
        <div className="mx-auto grid w-full max-w-[24rem] grid-cols-6 gap-1.5 sm:gap-2">
            {[...Array(length)].map((_, index) => (
                <input
                    key={index}
                    ref={(el) => { inputRefs.current[index] = el; }}
                    type={inputType}
                    inputMode="numeric"
                    maxLength={1}
                    value={value[index] || ""}
                    onChange={(e) => handleChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    className="aspect-square w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 text-center text-xl font-bold text-black outline-none transition-all focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20 font-parkinsans sm:text-2xl"
                />
            ))}
        </div>
    );
}
