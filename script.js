(() => {
  "use strict";

  const IMAGE_SELECTOR = "main img:not([data-no-lightbox])";

  let dialog;
  let previewImage;
  let caption;
  let previousButton;
  let nextButton;
  let triggerImage = null;
  let currentIndex = 0;

  function getGalleryImages() {
    return [...document.querySelectorAll(IMAGE_SELECTOR)].filter(
      (image) =>
        image.isConnected &&
        image.getClientRects().length > 0 &&
        !image.closest("[hidden]")
    );
  }

  function makeImageKeyboardAccessible(image) {
    if (!image.hasAttribute("tabindex")) {
      image.tabIndex = 0;
    }

    image.title ||= "Open larger image preview";
    image.setAttribute("aria-haspopup", "dialog");
    image.setAttribute("aria-keyshortcuts", "Enter Space");
  }

  function addStyles() {
    const style = document.createElement("style");

    style.textContent = `
      .gallery-lightbox {
        width: min(94vw, 1100px);
        max-width: none;
        max-height: 92vh;
        padding: 56px 64px 28px;
        overflow: auto;
        color: #f7f3ea;
        background: #151411;
        border: 1px solid #d6ae55;
        border-radius: 12px;
      }

      .gallery-lightbox::backdrop {
        background: rgb(0 0 0 / 88%);
        backdrop-filter: blur(3px);
      }

      .gallery-lightbox__figure {
        display: grid;
        justify-items: center;
        gap: 14px;
        margin: 0;
      }

      .gallery-lightbox__image {
        display: block;
        max-width: 100%;
        max-height: 72vh;
        object-fit: contain;
      }

      .gallery-lightbox__caption {
        max-width: 100%;
        color: #e5dcc8;
        font: 14px/1.5 Arial, Helvetica, sans-serif;
        text-align: center;
        overflow-wrap: anywhere;
      }

      .gallery-lightbox__button {
        min-width: 44px;
        min-height: 44px;
        padding: 8px 12px;
        color: #17130b;
        background: #d6ae55;
        border: 0;
        border-radius: 6px;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
      }

      .gallery-lightbox__button:hover {
        background: #f0d58d;
      }

      .gallery-lightbox__button:focus-visible {
        outline: 3px solid #fff;
        outline-offset: 3px;
      }

      .gallery-lightbox__close {
        position: absolute;
        top: 10px;
        right: 10px;
        font-size: 24px;
        line-height: 1;
      }

      .gallery-lightbox__previous,
      .gallery-lightbox__next {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        font-size: 20px;
      }

      .gallery-lightbox__previous {
        left: 10px;
      }

      .gallery-lightbox__next {
        right: 10px;
      }

      .gallery-lightbox__button:disabled {
        cursor: default;
        opacity: 0.45;
      }

      @media (max-width: 600px) {
        .gallery-lightbox {
          width: 96vw;
          padding: 58px 48px 22px;
        }

        .gallery-lightbox__image {
          max-height: 76vh;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createLightbox() {
    dialog = document.createElement("dialog");
    dialog.className = "gallery-lightbox";
    dialog.setAttribute("aria-label", "Gallery image preview");

    dialog.innerHTML = `
      <button
        class="gallery-lightbox__button gallery-lightbox__close"
        type="button"
        aria-label="Close image preview"
      >×</button>

      <button
        class="gallery-lightbox__button gallery-lightbox__previous"
        type="button"
        aria-label="Previous image"
      >‹</button>

      <figure class="gallery-lightbox__figure">
        <img class="gallery-lightbox__image" alt="">
        <figcaption class="gallery-lightbox__caption"></figcaption>
      </figure>

      <button
        class="gallery-lightbox__button gallery-lightbox__next"
        type="button"
        aria-label="Next image"
      >›</button>
    `;

    document.body.appendChild(dialog);

    previewImage = dialog.querySelector(".gallery-lightbox__image");
    caption = dialog.querySelector(".gallery-lightbox__caption");
    previousButton = dialog.querySelector(".gallery-lightbox__previous");
    nextButton = dialog.querySelector(".gallery-lightbox__next");

    dialog
      .querySelector(".gallery-lightbox__close")
      .addEventListener("click", () => dialog.close());

    previousButton.addEventListener("click", () => {
      showImage(currentIndex - 1);
    });

    nextButton.addEventListener("click", () => {
      showImage(currentIndex + 1);
    });


previewImage.addEventListener("touchstart", (event) => {
  const touch = event.changedTouches[0];

  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
}, { passive: true });

previewImage.addEventListener("touchend", (event) => {
  const touch = event.changedTouches[0];

  const differenceX = touch.clientX - touchStartX;
  const differenceY = touch.clientY - touchStartY;

  // Ignore small movements and vertical scrolling.
  if (
    Math.abs(differenceX) < 50 ||
    Math.abs(differenceX) <= Math.abs(differenceY)
  ) {
    return;
  }

  if (differenceX < 0) {
    showImage(currentIndex + 1);
  } else {
    showImage(currentIndex - 1);
  }
}, { passive: true });


    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });

    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showImage(currentIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showImage(currentIndex + 1);
      }
    });

    dialog.addEventListener("close", () => {
      if (triggerImage?.isConnected) {
        triggerImage.focus({ preventScroll: true });
      }
    });
  }

  function showImage(index) {
    const images = getGalleryImages();
    if (images.length === 0) return;

    currentIndex = (index + images.length) % images.length;

    const image = images[currentIndex];
    previewImage.src = image.currentSrc || image.src;
    previewImage.alt = image.alt || "Gallery image";

    const figureCaption = image
      .closest("figure")
      ?.querySelector("figcaption")
      ?.textContent
      ?.trim();

    caption.textContent = figureCaption || image.alt || "";

    const hasMultipleImages = images.length > 1;
    previousButton.hidden = !hasMultipleImages;
    nextButton.hidden = !hasMultipleImages;
  }

  function openImage(image) {
    const images = getGalleryImages();
    const index = images.indexOf(image);

    if (index < 0) return;

    triggerImage = image;
    showImage(index);

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  function handleImageClick(event) {
    const image = event.target.closest?.(IMAGE_SELECTOR);
    if (!image) return;

    makeImageKeyboardAccessible(image);

    if (
      event.button === 0 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      openImage(image);
    }
  }

  function handleImageKeydown(event) {
    const image = event.target.closest?.(IMAGE_SELECTOR);
    if (!image) return;

    makeImageKeyboardAccessible(image);

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openImage(image);
    }
  }

  function initialise() {
    addStyles();
    createLightbox();

    document
      .querySelectorAll(IMAGE_SELECTOR)
      .forEach(makeImageKeyboardAccessible);

    document.addEventListener("click", handleImageClick);
    document.addEventListener("keydown", handleImageKeydown);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) continue;

          if (node.matches(IMAGE_SELECTOR)) {
            makeImageKeyboardAccessible(node);
          }

          node
            .querySelectorAll(IMAGE_SELECTOR)
            .forEach(makeImageKeyboardAccessible);
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialise, { once: true });
  } else {
    initialise();
  }
})();
