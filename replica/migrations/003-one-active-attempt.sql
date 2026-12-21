create unique index if not exists attempts_one_in_progress_per_user on attempts (user_id) where status = 'in_progress';
