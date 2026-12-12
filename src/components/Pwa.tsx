
"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
    Smartphone,
    Share,
    PlusSquare,
    Download,
    CheckCircle2,
    MoreVertical,
    ArrowUpRight,
} from "lucide-react";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogCancel,
    AlertDialogAction,
} from "@/components/ui/dialog";
import Image from "next/image";

const STORAGE_KEY = "volleyball-crew-pwa-prompt-seen";

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{
        outcome: "accepted" | "dismissed";
        platform: string;
    }>;
}

type Platform = "ios" | "android";

export function PWAInstallModal() {
    const [open, setOpen] = useState(false);
    const [platform, setPlatform] = useState<Platform | null>(null);
    const [installPrompt, setInstallPrompt] =
        useState<BeforeInstallPromptEvent | null>(null);
    const [installing, setInstalling] = useState(false);

    const closeModal = useCallback(() => {
        localStorage.setItem(STORAGE_KEY, "true");
        setOpen(false);
    }, []);

    useEffect(() => {
        const isStandalone =
            window.matchMedia("(display-mode: standalone)").matches ||
            (navigator as Navigator & { standalone?: boolean }).standalone === true;

        if (isStandalone) {
            localStorage.setItem(STORAGE_KEY, "true");
            return;
        }

        if (localStorage.getItem(STORAGE_KEY)) return;

        const ua = navigator.userAgent;

        const isIOS =
            /iPad|iPhone|iPod/i.test(ua) ||
            (navigator.platform === "MacIntel" &&
                navigator.maxTouchPoints > 1);

        const isAndroid = /Android/i.test(ua);

        if (isIOS) {
            setPlatform("ios");
            setOpen(true);
        } else if (isAndroid) {
            setPlatform("android");
            setOpen(true);
        }

        const handleBeforeInstall = (event: Event) => {
            event.preventDefault();
            setInstallPrompt(event as BeforeInstallPromptEvent);
        };

        const handleInstalled = () => {
            localStorage.setItem(STORAGE_KEY, "true");
            setInstallPrompt(null);
            setOpen(false);
        };

        window.addEventListener(
            "beforeinstallprompt",
            handleBeforeInstall
        );

        window.addEventListener("appinstalled", handleInstalled);

        return () => {
            window.removeEventListener(
                "beforeinstallprompt",
                handleBeforeInstall
            );

            window.removeEventListener(
                "appinstalled",
                handleInstalled
            );
        };
    }, []);

    const handleInstall = async () => {
        if (!installPrompt) return;

        try {
            setInstalling(true);

            await installPrompt.prompt();

            const result = await installPrompt.userChoice;

            setInstallPrompt(null);

            if (result.outcome === "accepted") {
                localStorage.setItem(STORAGE_KEY, "true");
                setOpen(false);
            } else {
                closeModal();
            }
        } catch (error) {
            console.error("PWA installation failed:", error);
        } finally {
            setInstalling(false);
        }
    };

    if (!platform) return null;

    return (
        <AlertDialog
            open={open}
            onOpenChange={(value) => {
                if (!value) closeModal();
            }}
        >
            <AlertDialogContent className="max-w-110 flex flex-col max-h-[90svh] overflow-hidden bg-bg rounded-3xl p-0 gap-0">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-none"
                >
                    {/* Hero */}
                    <div className="relative overflow-hidden bg-linear-to-br from-brand/50 to-brand p-5 text-white">

                        <div className="relative flex flex-col gap-2 text-left">
                            <div className="text-xl font-bold tracking-tight text-white">
                                Take the crew everywhere!
                            </div>

                            <div className="text-xs flex items-center text-white/85">
                                Install Volleyball Crew on your phone for instant
                                access to games, players, and everything.
                                <Image
                                    alt={"volleyball"}
                                    src={"/icons/icon-512.png"}
                                    height={500}
                                    width={500}
                                    className="size-12 rounded-xl"
                                />
                            </div>
                        </div>


                    </div>

                    {/* Instructions */}
                    <div className="space-y-3 p-6">
                        {platform === "ios" ? (
                            <>
                                <p className="text-sm font-semibold">
                                    Add to your iPhone home screen
                                </p>

                                <div className="space-y-4">
                                    <Instruction
                                        icon={<Share />}
                                        number="01"
                                        title="Tap the Share button"
                                        description="At the bottom of Safari."
                                    />

                                    <Instruction
                                        icon={<PlusSquare />}
                                        number="02"
                                        title="Select Add to Home Screen"
                                        description="Scroll through the Share menu if necessary."
                                    />

                                    <Instruction
                                        icon={<CheckCircle2 />}
                                        number="03"
                                        title="Tap Add"
                                        description="Find Volleyball Crew on your home screen."
                                    />
                                </div>

                                <div className="rounded-xl bg-muted/50 p-3">
                                    <p className="text-xs text-gray-500 leading-5 text-muted-foreground">
                                        Make sure you're opening this website in Safari
                                        to follow these installation instructions.
                                    </p>
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="text-sm font-semibold">
                                    Install on your Android device
                                </p>

                                {installPrompt ? (
                                    <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-4">
                                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                            <Download className="size-5" />
                                        </div>

                                        <div className="min-w-0">
                                            <p className="text-sm font-medium">
                                                Ready to install
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                Add the app directly to your device.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <Instruction
                                            icon={<MoreVertical />}
                                            number="01"
                                            title="Open your browser menu"
                                            description="Tap the three-dot menu in Chrome."
                                        />

                                        <Instruction
                                            icon={<Download />}
                                            number="02"
                                            title="Select Install app"
                                            description="Or choose Add to Home screen."
                                        />

                                        <Instruction
                                            icon={<CheckCircle2 />}
                                            number="03"
                                            title="Confirm installation"
                                            description="Your app will appear on your home screen."
                                        />
                                    </div>
                                )}
                            </>
                        )}

                        {/* Actions */}
                        <AlertDialogFooter className="-mx-6 -mb-6 flex-col gap-2 border-t-0 bg-transparent p-0 sm:flex-col">
                            {platform === "android" && installPrompt && (
                                <AlertDialogAction
                                    onClick={handleInstall}
                                    disabled={installing}
                                    className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    {installing ? "Installing..." : "Install App"}
                                    <Download className="ml-2 size-4" />
                                </AlertDialogAction>
                            )}

                            <AlertDialogCancel
                                onClick={closeModal}
                                className="h-11 bg-brand w-10/12 mx-auto mb-5 rounded-xl border-0"
                            >
                                Maybe later
                            </AlertDialogCancel>
                        </AlertDialogFooter>

                        
                    </div>
                </motion.div>
            </AlertDialogContent>
        </AlertDialog>
    );
}

function Instruction({
    icon,
    number,
    title,
    description,
}: {
    icon: React.ReactNode;
    number: string;
    title: string;
    description: string;
}) {
    return (
        <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {icon}
            </div>

            <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{title}</p>
                <p className="text-xs text-muted-foreground">
                    {description}
                </p>
            </div>

            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                {number}
            </span>
        </div>
    );
}
