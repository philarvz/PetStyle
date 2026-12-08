import { Box } from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { palette } from '@/theme';
import {
  createPublicReservation,
  listPublicServices,
  type PublicReservationPayload,
  type PublicReservationResult,
  type PublicService,
  type QueuedReservationResult,
} from '../api';
import { LandingHeader } from '../components/LandingHeader';
import { HeroSection } from '../components/HeroSection';
import { ServicesSection } from '../components/ServicesSection';
import { BookingSection } from '../components/BookingSection';
import { LandingFooter } from '../components/LandingFooter';
import { ConfirmationDialog } from '../components/ConfirmationDialog';

export function LandingPage() {
  const bookingRef = useRef<HTMLElement | null>(null);
  const [preselectedServiceId, setPreselectedServiceId] = useState<number | null>(null);
  const [confirmation, setConfirmation] = useState<PublicReservationResult | null>(null);
  const [queuedConfirmation, setQueuedConfirmation] = useState<QueuedReservationResult | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const servicesQuery = useQuery({
    queryKey: ['public-services'],
    queryFn: listPublicServices,
  });

  const reserveMutation = useMutation({
    mutationFn: (payload: PublicReservationPayload) => createPublicReservation(payload),
    onSuccess: (outcome) => {
      setServerError(null);
      if (outcome.kind === 'queued') {
        setConfirmation(null);
        setQueuedConfirmation(outcome.data);
      } else {
        setQueuedConfirmation(null);
        setConfirmation(outcome.data);
      }
    },
    onError: (err: any) => {
      setServerError(err?.response?.data?.message ?? 'No pudimos registrar la cita. Intenta en un momento.');
    },
  });

  const scrollToBooking = () => {
    bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pickService = (s: PublicService) => {
    setPreselectedServiceId(s.id);
    scrollToBooking();
  };

  return (
    <Box sx={{ bgcolor: palette.white, minHeight: '100vh' }}>
      <LandingHeader onCtaClick={scrollToBooking} />
      <HeroSection onBookClick={scrollToBooking} />
      <ServicesSection
        services={servicesQuery.data ?? []}
        loading={servicesQuery.isPending}
        onPick={pickService}
      />
      <BookingSection
        ref={bookingRef}
        services={servicesQuery.data ?? []}
        preselectedServiceId={preselectedServiceId}
        submitting={reserveMutation.isPending}
        error={serverError}
        onSubmit={(payload) => reserveMutation.mutate(payload)}
      />
      <LandingFooter />
      <ConfirmationDialog
        open={!!confirmation}
        result={confirmation}
        onClose={() => {
          setConfirmation(null);
          setPreselectedServiceId(null);
        }}
      />
      <ConfirmationDialog
        open={!!queuedConfirmation}
        queued={queuedConfirmation}
        onClose={() => {
          setQueuedConfirmation(null);
          setPreselectedServiceId(null);
        }}
      />
    </Box>
  );
}
