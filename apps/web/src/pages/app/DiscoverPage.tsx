import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion, useMotionValue, useTransform } from "framer-motion";
import { Heart, Star, X } from "lucide-react";
import { formatDistance } from "@drunky/business-logic";
import type { DiscoveryCard, SwipeDirection } from "@drunky/shared";
import { useLocationAdapter } from "../../adapters/location";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { api } from "../../lib/api";

function SwipeCard({ card, onSwipe, disabled }: { card: DiscoveryCard; onSwipe: (direction: SwipeDirection) => void; disabled: boolean }) {
  const x = useMotionValue(0);
  const likeOpacity = useTransform(x, [0, 120], [0, 1]);
  const passOpacity = useTransform(x, [-120, 0], [1, 0]);

  return (
    <motion.div
      className="relative"
      drag={disabled ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      style={{ x }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 100) onSwipe("like");
        if (info.offset.x < -100) onSwipe("pass");
      }}
    >
      <motion.div style={{ opacity: passOpacity }} className="absolute left-4 top-4 z-10 rotate-[-10deg] rounded border-2 border-danger px-3 text-danger">PASS</motion.div>
      <motion.div style={{ opacity: likeOpacity }} className="absolute right-4 top-4 z-10 rotate-10 rounded border-2 border-success px-3 text-success">LIKE</motion.div>
      <Card className="overflow-hidden p-0">
        {card.primaryPhotoUrl ? (
          <div className="h-72 bg-cover bg-center" style={{ backgroundImage: `url("${card.primaryPhotoUrl}")` }} />
        ) : (
          <div className="h-72 bg-gradient-to-br from-primary to-secondary" />
        )}
        <div className="p-5">
          <h2 className="text-2xl font-bold">{card.displayName}, {card.age}</h2>
          <p className="text-sm text-muted">{formatDistance(card.distanceKm)} · {card.availability}</p>
          <p className="mt-3">{card.bio || "New to Drunky"}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {card.interests.map((value) => <span key={`interest-${value}`} className="rounded-full bg-primary/20 px-3 py-1 text-xs">{value}</span>)}
            {card.drinks.map((value) => <span key={`drink-${value}`} className="rounded-full bg-accent/20 px-3 py-1 text-xs">{value}</span>)}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

export default function DiscoverPage() {
  const [radiusKm, setRadiusKm] = useState(10);
  const [cardIndex, setCardIndex] = useState(0);
  const location = useLocationAdapter();
  useEffect(() => { void location.requestAndSend(); }, []);

  const feedQuery = useQuery({
    queryKey: ["discovery", radiusKm],
    queryFn: () => api.discovery.feed({ radiusKm }) as Promise<DiscoveryCard[]>,
  });
  const swipeMutation = useMutation({
    mutationFn: (input: { targetId: string; direction: SwipeDirection }) => api.discovery.swipe(input),
    onSuccess: () => setCardIndex((current) => current + 1),
  });
  const cards = feedQuery.data || [];
  const currentCard = cards[cardIndex];
  const swipe = (direction: SwipeDirection) => {
    if (currentCard && !swipeMutation.isPending) {
      swipeMutation.mutate({ targetId: currentCard.id, direction });
    }
  };

  return (
    <main className="mx-auto max-w-md p-4">
      <div className="mb-4 flex items-center gap-3">
        <label htmlFor="discovery-radius" className="text-sm">Radius: {radiusKm} km</label>
        <input id="discovery-radius" className="flex-1" type="range" min={1} max={15} value={radiusKm} onChange={(event) => { setRadiusKm(Number(event.target.value)); setCardIndex(0); }} />
      </div>
      {feedQuery.isPending && <Card role="status">Finding people nearby…</Card>}
      {feedQuery.isError && <Card role="alert" className="border-danger">
        <p>Couldn’t load discovery profiles. {feedQuery.error.message}</p>
        <Button className="mt-3" variant="secondary" onClick={() => void feedQuery.refetch()}>Try again</Button>
      </Card>}
      {swipeMutation.isError && <Card role="alert" className="mb-3 border-danger">
        <p>Your swipe wasn’t saved. {swipeMutation.error.message}</p>
        <Button className="mt-2" variant="secondary" onClick={() => swipeMutation.reset()}>Dismiss</Button>
      </Card>}
      {feedQuery.isSuccess && !currentCard && <Card className="py-16 text-center">
        <h2 className="text-xl">No one nearby right now</h2>
        <p className="mt-2 text-muted">Try a larger radius or check back later.</p>
      </Card>}
      {currentCard && <SwipeCard key={currentCard.id} card={currentCard} onSwipe={swipe} disabled={swipeMutation.isPending} />}
      <div className="mt-5 flex justify-center gap-5">
        <Button aria-label="Pass" variant="secondary" className="h-14 w-14 rounded-full p-0" disabled={!currentCard || swipeMutation.isPending} onClick={() => swipe("pass")}><X className="mx-auto" /></Button>
        <Button aria-label="Super like" variant="secondary" className="h-14 w-14 rounded-full p-0 text-secondary" disabled={!currentCard || swipeMutation.isPending} onClick={() => swipe("super_like")}><Star className="mx-auto" /></Button>
        <Button aria-label="Like" className="h-14 w-14 rounded-full p-0" disabled={!currentCard || swipeMutation.isPending} onClick={() => swipe("like")}><Heart className="mx-auto" /></Button>
      </div>
    </main>
  );
}
