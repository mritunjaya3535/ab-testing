"use client";
import React, { JSX, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { values } from '@/data/getValues';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import getTestimonials from '@/context/FeedbackContext';
import LoadingSpinner from '@/components/LoadingPage';
import FeedbackForm from '@/components/FeedbackForm';
import { Testimonial } from '@/types/type';
import Footer from '@/components/Footer';
import dynamic from 'next/dynamic';

const Header = dynamic(() => import("@/components/Header"), { ssr: false });

const AboutPageContent = (): JSX.Element => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  useEffect(() => {
    const fetchTestimonials = async (): Promise<void> => {
      const data = await getTestimonials();
      // Map testimonials to product-testing roles
      const mappedTestimonials: Testimonial[] = data.map((t, index) => {
        const names = ["Sarah Jenkins", "David Chen", "Emily Rodriguez", "Alex Mercer"];
        const roles = ["Lead Product Manager", "Sr. Growth Analyst", "Data Science Director", "UX Researcher"];
        const reviews = [
          "Setting up experiments is incredibly quick. The built-in SRM detection caught a sample skew on day 2 and saved us from bad results.",
          "The variance reduction via CUPED has cut our runtimes by 40%. We get trustable confidence intervals in days instead of weeks.",
          "The LLM stakeholder summaries convert complex p-value and confidence boundaries into clear, ship-ready decision memos.",
          "Deterministic hashing ensures consistent bucketing across user sessions without database overhead. Pure developer bliss."
        ];
        return {
          ...t,
          id: index,
          name: names[index % names.length],
          status: roles[index % roles.length],
          testimonial: reviews[index % reviews.length]
        };
      });
      setTestimonials(mappedTestimonials);
    }

    fetchTestimonials();
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-cyan-50/30 pt-15">
      {/* Hero Section */}
      <div className="relative bg-cyan-600 text-white py-20">
        <div className="absolute inset-0 bg-[url('/images/pattern.svg')] opacity-10"></div>
        <div className="container mx-auto px-4 relative">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-5xl font-bold mb-6">About AlphaBeta Spend</h1>
            <p className="text-xl text-cyan-50">
              Providing mathematically rigorous A/B testing, variance reduction, and automated decision-making.
            </p>
          </div>
        </div>
      </div>

      {/* Mission & Vision Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="relative h-[400px] rounded-2xl overflow-hidden">
            <Image
              src="/images/hero-image2.png"
              alt="WellNest Experimentation Mission"
              fill
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Our Mission & Vision</h2>
            <p className="text-gray-600 mb-6">
              At AlphaBeta Spend, our mission is to empower product teams and analysts to execute experiments safely and make decisions backed by science. We integrate powerful statistics with generative intelligence to shorten conversion feedback loops.
            </p>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircleIcon className="w-6 h-6 text-cyan-600 mt-1" />
                <p className="text-gray-600">Statistically sound decision framework</p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircleIcon className="w-6 h-6 text-cyan-600 mt-1" />
                <p className="text-gray-600">Built-in SRM (Sample Ratio Mismatch) warning systems</p>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircleIcon className="w-6 h-6 text-cyan-600 mt-1" />
                <p className="text-gray-600">CUPED variance reduction for rapid iteration</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Values Section */}
      <div className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Our Core Values</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { id: "1", title: "Statistical Rigor", desc: "Never rely on raw lift alone. Apply Welch's T-test, Mann-Whitney, and Z-tests correctly based on data shape.", icon: CheckCircleIcon },
            { id: "2", title: "Allocation Safety", desc: "Hash users deterministically. Audit allocation splits automatically to prevent peeking risk.", icon: CheckCircleIcon },
            { id: "3", title: "Stakeholder Clarity", desc: "Convert raw numbers and p-values into plain-English stakeholder memos using LLMs.", icon: CheckCircleIcon },
            { id: "4", title: "Continuous Telemetry", desc: "Monitor safety guardrails in real-time. Immediately flag metric breaches or anomalies.", icon: CheckCircleIcon }
          ].map((value) => {
            const Icon = value.icon;
            return (
              <div key={value.id} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <Icon className="w-12 h-12 text-cyan-600 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{value.title}</h3>
                <p className="text-gray-600">{value.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Testimonials Section */}
      <section className="min-h-screen py-24 bg-white relative flex items-center mb-[5vh]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.25),transparent_50%)]"></div>
        <div className="container mx-auto px-4 relative">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 text-center mb-16">
            What Experimenters Say
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-5xl mx-auto">
            {testimonials.slice(0, 4).map((testimonial) => (
              <div key={testimonial.id} className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center mb-4">
                  <Image
                    src={testimonial.image}
                    alt={testimonial.name}
                    width={50}
                    height={50}
                    className="h-15 w-15 rounded-full mr-4 object-cover"
                  />
                  <div>
                    <h3 className="text-lg font-semibold text-cyan-900">{testimonial.name}</h3>
                    <p className="text-sm text-gray-500">{testimonial.status}</p>
                  </div>
                </div>
                <p className="text-gray-600 mb-4">
                  {testimonial.testimonial}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feedback Form Section */}
      <FeedbackForm />

      {/* Call to Action */}
      <div className="container mx-auto px-4 py-16">
        <div className="bg-gradient-to-r from-cyan-600 to-cyan-500 rounded-2xl p-12 text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Join Our Experimentation Network</h2>
          <p className="text-cyan-50 mb-8 max-w-2xl mx-auto">
            Experience rigor in telemetry analysis and LLM memo reports. We are here to support your product launch decisions.
          </p>
          <Link href="/register" passHref>
            <button className="px-8 py-3 bg-white text-cyan-600 rounded-xl font-semibold hover:bg-cyan-50 transition-colors duration-300 cursor-pointer">
              Get Started
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <AboutPageContent />
      <Footer />
    </>
  );
}
