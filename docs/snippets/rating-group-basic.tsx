import { Field } from '@shapeon/react/field'
import { RatingGroup } from '@shapeon/react/rating-group'
import { useState } from 'react'

export function Review() {
  const [rating, setRating] = useState<number | null>(3.5)
  return (
    <Field label="Your rating">
      <RatingGroup name="rating" value={rating} onValueChange={setRating} allowHalf />
    </Field>
  )
}
