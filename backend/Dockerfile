# Pehle python:3.9 tha, ab 3.11 kar diya hai
FROM python:3.11-slim 

WORKDIR /code

# Dependencies install karein
COPY ./requirements.txt /code/requirements.txt

# Pip ko upgrade karein taake naye packages install ho sakein
RUN pip install --no-cache-dir --upgrade pip

# Requirements install karein
RUN pip install --no-cache-dir -r /code/requirements.txt

# App copy karein
COPY ./app /code/app

# Port expose karein
EXPOSE 8000

# Server chalayen
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]