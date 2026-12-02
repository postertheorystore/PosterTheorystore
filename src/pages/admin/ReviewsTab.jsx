
import React, { useEffect, useState } from 'react';
import { Star, Trash2, Pencil, Plus, X } from 'lucide-react';
import api from '../../lib/api';
import { h, useAction, Spinner, Input, Label } from './shared';


const EMPTY_FORM = {
  customer_name: '',
  review_text: '',
  rating: '5',
  image_url: '',
  span: 'short',
  status: 'published',
};

const statusClass = {
  published: 'border-green-500 text-green-600',
  draft: 'border-yellow-500 text-yellow-600',
  hidden: 'border-z-border/30 text-z-muted',
};

function RatingStars({ rating }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${
            i < rating
              ? 'fill-z-orange text-z-orange'
              : 'text-z-border/40'
          }`}
        />
      ))}
    </div>
  );
}

export default function ReviewsTab({ token }) {
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);

  const { loading: reviewLoading, run: runReview } = useAction();

  const fetchReviews = async () => {
    try {
      const res = await api.get('/api/admin/reviews', h(token));
      setReviews(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to load reviews');
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [token]);

  const updateForm = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = async (event) => {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please select an image file");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert("Image must be smaller than 5 MB");
    return;
  }

  const formData = new FormData();
  formData.append("image", file);

  try {
    setUploadingImage(true);

    const response = await api.post(
      "/api/admin/reviews/upload-image",
      formData,
      h(token)
    );

    updateForm("image_url", response.data.image_url);
  } catch (error) {
    console.error("Review image upload failed:", error);
    alert("Image upload failed. Please try again.");
  } finally {
    setUploadingImage(false);

    // Allows selecting the same file again
    event.target.value = "";
  }
};

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleSubmit = async e => {
    e.preventDefault();

    if (!form.customer_name.trim() || !form.review_text.trim()) {
      return alert('Customer name and review text are required');
    }

    const payload = {
      ...form,
      customer_name: form.customer_name.trim(),
      review_text: form.review_text.trim(),
      rating: Number(form.rating),
      image_url: form.image_url.trim() || null,
    };

    await runReview(async () => {
      try {
        if (editingId !== null) {
          const res = await api.put(
            `/api/admin/reviews/${editingId}`,
            payload,
            h(token)
          );

          setReviews(prev =>
            prev.map(review =>
              review.id === editingId ? res.data : review
            )
          );
        } else {
          const res = await api.post(
            '/api/admin/reviews',
            payload,
            h(token)
          );

          setReviews(prev => [res.data, ...prev]);
        }

        resetForm();
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to save review');
      }
    });
  };

  const startEdit = review => {
    setEditingId(review.id);
    setForm({
      customer_name: review.customer_name,
      review_text: review.review_text,
      rating: String(review.rating),
      image_url: review.image_url || '',
      span: review.span,
      status: review.status,
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const changeStatus = async (review, status) => {
    await runReview(async () => {
      try {
        const res = await api.patch(
          `/api/admin/reviews/${review.id}/status`,
          { status },
          h(token)
        );

        setReviews(prev =>
          prev.map(item =>
            item.id === review.id ? res.data : item
          )
        );
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to update status');
      }
    });
  };

  const deleteReview = async review => {
    if (!window.confirm(`Delete the review from ${review.customer_name}?`)) {
      return;
    }

    await runReview(async () => {
      try {
        await api.delete(
          `/api/admin/reviews/${review.id}`,
          h(token)
        );

        setReviews(prev =>
          prev.filter(item => item.id !== review.id)
        );

        if (editingId === review.id) {
          resetForm();
        }
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to delete review');
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Create / Edit form */}
      <div className="lg:col-span-4">
        <div className="border-2 border-z-border/20 p-5 bg-z-paper shadow-[4px_4px_0px_0px_var(--color-z-shadow)]">
          <div className="flex items-center justify-between border-b-2 border-z-orange/30 pb-2 mb-4">
            <h3 className="text-[11px] font-mono font-black uppercase text-z-ink">
              {editingId !== null ? 'Edit Review' : 'Add Review'}
            </h3>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="text-z-muted hover:text-z-orange"
                title="Cancel editing"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              label="Customer Name"
              value={form.customer_name}
              onChange={v => updateForm('customer_name', v)}
              required
            />

            <div>
              <Label>Review</Label>
              <textarea
                value={form.review_text}
                onChange={e => updateForm('review_text', e.target.value)}
                required
                rows={5}
                maxLength={2000}
                placeholder="Write the customer's review..."
                className="w-full bg-z-paper border-2 border-z-border/30 px-3 py-2 text-[11px] font-mono text-z-ink focus:outline-none focus:border-z-orange transition-colors resize-y"
              />
              <p className="text-[9px] font-mono text-z-muted text-right mt-1">
                {form.review_text.length}/2000
              </p>
            </div>

           <div className="space-y-3">
  <Label>Review Image</Label>

  <label className="inline-flex cursor-pointer items-center rounded-lg border-2 border-z-border/30 px-4 py-2 text-sm font-mono uppercase text-z-ink hover:border-z-orange transition-colors">
    {uploadingImage ? 'Uploading image...' : 'Choose image'}

    <input
      type="file"
      accept="image/*"
      onChange={handleImageUpload}
      disabled={uploadingImage}
      className="sr-only"
    />
  </label>

  {form.image_url && (
    <div className="flex items-start gap-3">
      <img
        src={form.image_url}
        alt="Review preview"
        className="h-24 w-24 rounded-lg object-cover"
      />

      <button
        type="button"
        onClick={() => updateForm('image_url', '')}
        className="text-sm text-red-400 hover:text-red-300"
      >
        Remove image
      </button>
    </div>
  )}
</div>
            <div>
              <Label>Rating</Label>
              <select
                value={form.rating}
                onChange={e => updateForm('rating', e.target.value)}
                className="w-full bg-z-paper border-2 border-z-border/30 px-3 py-2 text-[11px] font-mono uppercase text-z-ink focus:outline-none focus:border-z-orange transition-colors"
              >
                {[5, 4, 3, 2, 1].map(value => (
                  <option key={value} value={value}>
                    {value} Star{value > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label>Pin Layout</Label>
              <select
                value={form.span}
                onChange={e =>
                  updateForm('span', e.target.value)
                }
                className="w-full bg-z-paper border-2 border-z-border/30 px-3 py-2 text-[11px] font-mono uppercase text-z-ink focus:outline-none focus:border-z-orange transition-colors"
              >
                <option value="short">Short</option>
                <option value="tall">Tall</option>
                <option value="wide">Wide</option>
              </select>
            </div>

            <div>
              <Label>Status</Label>
              <select
                value={form.status}
                onChange={e =>
                  updateForm('status', e.target.value)
                }
                className="w-full bg-z-paper border-2 border-z-border/30 px-3 py-2 text-[11px] font-mono uppercase text-z-ink focus:outline-none focus:border-z-orange transition-colors"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={reviewLoading}
              className="w-full bg-z-orange text-white py-2.5 text-[10px] font-mono font-black uppercase active:scale-95 transition-all hover:bg-z-orange-dark disabled:opacity-50 shadow-[4px_4px_0px_0px_var(--color-z-shadow)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px]"
            >
              {reviewLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <Spinner /> Saving...
                </span>
              ) : editingId !== null ? (
                'Update Review'
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Plus className="w-3.5 h-3.5" /> Add Review
                </span>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Reviews list */}
      <div className="lg:col-span-8">
        <h3 className="text-[11px] font-mono font-black uppercase text-z-ink mb-4">
          Reviews <span className="text-z-orange">({reviews.length})</span>
        </h3>

        {loadingReviews ? (
          <div className="flex items-center gap-2 text-[10px] font-mono text-z-muted">
            <Spinner /> Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="border-2 border-dashed border-z-border/30 p-8 text-center">
            <p className="text-[10px] font-mono uppercase text-z-muted">
              No reviews yet. Add your first review.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map(review => (
              <div
                key={review.id}
                className="border-2 border-z-border/20 p-4 bg-z-paper"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <p className="text-[11px] font-mono font-black uppercase text-z-ink">
                        {review.customer_name}
                      </p>

                      <span
                        className={`px-2 py-0.5 text-[8px] font-mono font-black uppercase border ${statusClass[review.status]}`}
                      >
                        {review.status}
                      </span>

                      <span className="text-[8px] font-mono uppercase text-z-muted">
                        {review.source}
                      </span>
                    </div>

                    <RatingStars rating={review.rating} />

                    <p className="text-[11px] font-mono text-z-ink mt-3 whitespace-pre-wrap break-words">
                      {review.review_text}
                    </p>

                    <p className="text-[9px] font-mono uppercase text-z-muted mt-3">
                      Layout: {review.span}
                    </p>
                  </div>

                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(review)}
                      disabled={reviewLoading}
                      title="Edit review"
                      className="text-z-muted hover:text-z-orange disabled:opacity-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteReview(review)}
                      disabled={reviewLoading}
                      title="Delete review"
                      className="text-red-500 hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-z-border/20">
                  {review.status !== 'published' && (
                    <button
                      type="button"
                      onClick={() => changeStatus(review, 'published')}
                      disabled={reviewLoading}
                      className="px-2 py-1 text-[8px] font-mono font-black uppercase border-2 border-green-500 text-green-600 disabled:opacity-50"
                    >
                      Publish
                    </button>
                  )}

                  {review.status !== 'draft' && (
                    <button
                      type="button"
                      onClick={() => changeStatus(review, 'draft')}
                      disabled={reviewLoading}
                      className="px-2 py-1 text-[8px] font-mono font-black uppercase border-2 border-yellow-500 text-yellow-600 disabled:opacity-50"
                    >
                      Set Draft
                    </button>
                  )}

                  {review.status !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() => changeStatus(review, 'hidden')}
                      disabled={reviewLoading}
                      className="px-2 py-1 text-[8px] font-mono font-black uppercase border-2 border-z-border/30 text-z-muted disabled:opacity-50"
                    >
                      Hide
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
