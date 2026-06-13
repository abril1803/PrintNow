import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Printer, Zap, Lock } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-3xl space-y-8">
          <div className="space-y-4">
            <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
              Print smarter. <br />
              <span className="text-primary">Skip the queue.</span>
            </h1>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground sm:text-xl">
              Upload your documents, pay with QRIS, and print instantly at any PrintNow kiosk across the FEB Unpad campus.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="w-full sm:w-auto h-14 px-8 text-base">
                Get Started
                <ArrowRight className="ml-2 size-5" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="w-full sm:w-auto h-14 px-8 text-base">
                Sign In
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 pt-16">
            <div className="flex flex-col items-center space-y-3">
              <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Printer className="size-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Self-Service</h3>
              <p className="text-sm text-muted-foreground text-center">Print from anywhere, pick up at your convenience.</p>
            </div>
            <div className="flex flex-col items-center space-y-3">
              <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Zap className="size-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Instant QRIS</h3>
              <p className="text-sm text-muted-foreground text-center">Seamless cashless payments. No top-ups required.</p>
            </div>
            <div className="flex flex-col items-center space-y-3">
              <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="size-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Secure & Private</h3>
              <p className="text-sm text-muted-foreground text-center">Your files are encrypted and automatically deleted.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}