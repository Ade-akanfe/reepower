"use client";

import Image from "next/image";
import Link from "next/link";
import SectionWrapper from "./SectionWrapper";

interface RecyclableItem {
  id: number;
  image: string;
  type: string;
  weight: string;
  price: string;
  href: string;
  actionLabel: string;
}

interface RecyclablesGridProps {
  title: string;
  titleHighlight: string;
  description: string;
  items: RecyclableItem[];
  buttonText?: string;
  statusMessage?: string;
  statusIsError?: boolean;
}

export default function RecyclablesGrid({
  title,
  titleHighlight,
  description,
  items,
  buttonText = "See All",
  statusMessage = "No active listings in this category right now.",
  statusIsError = false,
}: RecyclablesGridProps) {
  const renderItemContent = (item: typeof items[0]) => (
    <>
      <div className="relative w-full h-[200px]">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.type}
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">
            No image available
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
            <svg
              className="w-4 h-4 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </div>
          <span className="text-sm font-semibold text-black font-parkinsans">
            {item.type}
          </span>
        </div>
        <div className="space-y-2 mb-4">
          <p className="text-sm text-gray-600 font-parkinsans">
            Weight: <span className="font-semibold">{item.weight}</span>
          </p>
          <p className="text-sm text-gray-600 font-parkinsans">
            Price: <span className="font-semibold">{item.price}</span>
          </p>
        </div>
        <Link
          href={item.href}
          className="w-full px-4 py-2 rounded-lg bg-green-600 text-white font-parkinsans font-semibold hover:bg-green-700 transition-colors text-center inline-block"
        >
          {item.actionLabel}
        </Link>
      </div>
    </>
  );

  return (
    <section className="w-full bg-white py-16 sm:py-20 lg:py-24">
      <SectionWrapper className="container mx-auto px-4 sm:px-6 lg:px-12 xl:px-16">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center lg:items-start md:justify-between mb-12">
          <div className="mb-6 md:mb-0 md:flex-1">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 text-black leading-tight font-parkinsans">
              {title.split(titleHighlight)[0]}
              <span className="text-green-600">{titleHighlight}</span>
              {title.split(titleHighlight)[1]}
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed max-w-2xl font-parkinsans">
              {description}
            </p>
          </div>
          <div className="md:ml-8">
            <Link
              href="/marketplace"
              className="px-8 py-4 rounded-lg border border-green-600 text-green-600 font-parkinsans font-semibold hover:bg-green-50 transition-colors inline-block"
            >
              {buttonText}
            </Link>
          </div>
        </div>

        {/* Items Grid */}
        {!items.length ? (
          <p role={statusIsError ? "alert" : "status"} className={`rounded-lg border p-5 text-sm ${statusIsError ? "border-red-200 bg-red-50 text-red-700" : "border-gray-200 bg-gray-50 text-gray-600"}`}>
            {statusMessage}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                {renderItemContent(item)}
              </div>
            ))}
          </div>
        )}
      </SectionWrapper>
    </section>
  );
}
