FROM python:3.11-slim 

WORKDIR /code

# Dependencies
COPY ./requirements.txt /code/requirements.txt
RUN pip install --no-cache-dir --upgrade pip
RUN pip install --no-cache-dir -r /code/requirements.txt

# App Copy
COPY ./app /code/app

# Directory for PDFs (Ta k error na aye)
RUN mkdir -p /code/uploads

EXPOSE 8000

# --reload HATA diya ha (Production k liye)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]